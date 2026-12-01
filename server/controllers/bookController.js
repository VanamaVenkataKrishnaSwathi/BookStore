const asyncHandler = require('express-async-handler');
const fs = require('fs');
const path = require('path');
const { randomUUID } = require('crypto');
const mongoose = require('mongoose');
const Book = require('../models/Book');
const Category = require('../models/Category');
const DeliveryAssignment = require('../models/DeliveryAssignment');
const { createAssignment, reassign, closeAssignment } = require('../services/deliveryAssignmentService');
const { publishedBookQuery, isBookPublished } = require('../utils/bookAvailability');

const SELLER_BOOK_FIELDS = [
  'title',
  'author',
  'description',
  'genre',
  'category',
  'price',
  'discountedPrice',
  'coverImage',
  'isbn',
  'condition',
  'publisher',
  'publishedDate',
  'pages',
  'language',
  'stock',
];

const pickSellerBookFields = (data, includeVisibility = false) => {
  const allowedFields = includeVisibility
    ? [...SELLER_BOOK_FIELDS, 'isActive']
    : SELLER_BOOK_FIELDS;
  return Object.fromEntries(
    Object.entries(data).filter(([field]) => allowedFields.includes(field))
  );
};

const uploadBookCover = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error('Choose a cover image to upload');
  }

  const extensions = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
  };
  const extension = extensions[req.file.mimetype];
  const image = req.file.buffer;
  const isJpeg = extension === '.jpg' && image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff;
  const isPng = extension === '.png' && image.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isWebp = extension === '.webp' && image.toString('ascii', 0, 4) === 'RIFF' && image.toString('ascii', 8, 12) === 'WEBP';
  if (!isJpeg && !isPng && !isWebp) {
    res.status(400);
    throw new Error('Uploaded file is not a valid JPG, PNG, or WebP image');
  }
  const uploadDirectory = path.join(__dirname, '..', 'uploads', 'books');
  await fs.promises.mkdir(uploadDirectory, { recursive: true });
  const filename = `${randomUUID()}${extension}`;
  await fs.promises.writeFile(path.join(uploadDirectory, filename), image);

  res.status(201).json({
    success: true,
    coverImage: `${req.protocol}://${req.get('host')}/uploads/books/${filename}`,
  });
});

// @desc    Get all books with filter, search, sort, paginate
// @route   GET /api/books
// @access  Public
const getBooks = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 12;
  const skip = (page - 1) * limit;

  const query = { ...publishedBookQuery };

  // Search
  if (req.query.search) {
    query.$text = { $search: req.query.search };
  }

  // Category filter
  if (req.query.category) {
    const cat = await Category.findOne({ slug: req.query.category });
    if (cat) query.category = cat._id;
  }

  // Genre filter
  if (req.query.genre) {
    query.genre = { $regex: req.query.genre, $options: 'i' };
  }

  // Price filter
  if (req.query.minPrice || req.query.maxPrice) {
    query.price = {};
    if (req.query.minPrice) query.price.$gte = parseFloat(req.query.minPrice);
    if (req.query.maxPrice) query.price.$lte = parseFloat(req.query.maxPrice);
  }

  // Rating filter
  if (req.query.rating) {
    query.rating = { $gte: parseFloat(req.query.rating) };
  }

  // Featured filter
  if (req.query.featured === 'true') {
    query.isFeatured = true;
  }

  // Sort
  let sort = {};
  switch (req.query.sort) {
    case 'price_asc':
      sort = { price: 1 };
      break;
    case 'price_desc':
      sort = { price: -1 };
      break;
    case 'rating':
      sort = { rating: -1 };
      break;
    case 'newest':
      sort = { createdAt: -1 };
      break;
    case 'title':
      sort = { title: 1 };
      break;
    default:
      sort = req.query.search
        ? { score: { $meta: 'textScore' } }
        : { createdAt: -1 };
  }

  const total = await Book.countDocuments(query);
  const books = await Book.find(query)
    .populate('category', 'name slug')
    .sort(sort)
    .skip(skip)
    .limit(limit)
    .lean();

  res.json({
    success: true,
    count: books.length,
    total,
    pages: Math.ceil(total / limit),
    currentPage: page,
    books,
  });
});

// @desc    Get featured books
// @route   GET /api/books/featured
// @access  Public
const getFeaturedBooks = asyncHandler(async (req, res) => {
  const books = await Book.find({ ...publishedBookQuery, isFeatured: true })
    .populate('category', 'name slug')
    .limit(8)
    .lean();

  res.json({ success: true, books });
});

// @desc    Get single book
// @route   GET /api/books/:id
// @access  Public
const getBook = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id)
    .populate('category', 'name slug')
    .lean();

  if (!isBookPublished(book)) {
    res.status(404);
    throw new Error('Book not found');
  }

  res.json({ success: true, book });
});

// @desc    Create book
// @route   POST /api/books
// @access  Admin
const createBook = asyncHandler(async (req, res) => {
  const bookData = req.user.role === 'seller'
    ? {
        ...pickSellerBookFields(req.body),
        seller: req.user._id,
        isFeatured: false,
        isActive: true,
        approvalStatus: 'approved',
        approvalNotes: '',
        collectionStatus: 'received_at_admin',
        collectionHistory: [{
          status: 'received_at_admin',
          updatedBy: req.user._id,
          note: 'Published when submitted by seller',
        }],
      }
    : {
        ...req.body,
        approvalStatus: 'approved',
        collectionStatus: 'received_at_admin',
      };
  if (!mongoose.Types.ObjectId.isValid(bookData.category) ||
      !await Category.exists({ _id: bookData.category })) {
    res.status(400);
    throw new Error('Select a valid book category');
  }
  const book = await Book.create(bookData);
  await book.populate('category', 'name slug');
  res.status(201).json({ success: true, book });
});

// @desc    Update book
// @route   PUT /api/books/:id
// @access  Admin
const updateBook = asyncHandler(async (req, res) => {
  const existingBook = await Book.findById(req.params.id);
  if (!existingBook) {
    res.status(404);
    throw new Error('Book not found');
  }
  if (
    req.user.role === 'seller' &&
    existingBook.seller?.toString() !== req.user._id.toString()
  ) {
    res.status(403);
    throw new Error('You can only update books in your inventory');
  }

  if (
    req.user.role === 'seller' &&
    req.body.isActive !== undefined &&
    existingBook.collectionStatus !== 'received_at_admin'
  ) {
    res.status(400);
    throw new Error('A book cannot be published before it is received and verified');
  }

  const updates = req.user.role === 'seller'
    ? pickSellerBookFields(req.body, existingBook.collectionStatus === 'received_at_admin')
    : { ...req.body };
  if (
    updates.category !== undefined &&
    (!mongoose.Types.ObjectId.isValid(updates.category) ||
      !await Category.exists({ _id: updates.category }))
  ) {
    res.status(400);
    throw new Error('Select a valid book category');
  }
  if (
    req.user.role === 'seller' &&
    existingBook.approvalStatus === 'rejected' &&
    Object.keys(updates).some((field) => field !== 'isActive')
  ) {
    updates.approvalStatus = 'pending_approval';
    updates.approvalNotes = '';
    updates.collectionStatus = 'not_requested';
  }
  const book = await Book.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  }).populate('category', 'name slug');

  if (!book) {
    res.status(404);
    throw new Error('Book not found');
  }

  res.json({ success: true, book });
});

// @desc    Delete book (soft delete)
// @route   DELETE /api/books/:id
// @access  Admin
const deleteBook = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id);
  if (!book) {
    res.status(404);
    throw new Error('Book not found');
  }
  if (
    req.user.role === 'seller' &&
    book.seller?.toString() !== req.user._id.toString()
  ) {
    res.status(403);
    throw new Error('You can only remove books from your inventory');
  }
  book.isActive = false;
  await book.save();
  res.json({ success: true, message: 'Book removed' });
});

const getAdminBooks = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const query = {};
  if (req.query.search) {
    const search = String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { author: { $regex: search, $options: 'i' } },
    ];
  }
  if (req.query.approvalStatus) query.approvalStatus = req.query.approvalStatus;
  if (req.query.collectionStatus) query.collectionStatus = req.query.collectionStatus;

  const total = await Book.countDocuments(query);
  const books = await Book.find(query)
    .populate('category', 'name slug')
    .populate('seller', 'name email phone')
    .populate('collectionPerson', 'name email phone')
    .populate('collectionAssignment')
    .sort({ updatedAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  res.json({ success: true, books, total, pages: Math.ceil(total / limit), currentPage: page });
});

const updateBookWorkflow = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id);
  if (!book) {
    res.status(404);
    throw new Error('Book not found');
  }

  const { approvalStatus, collectionStatus, note = '' } = req.body;
  const requestedPerson = req.body.deliveryPerson;
  const approvalTransitions = {
    pending_approval: ['approved', 'rejected'],
  };
  const collectionTransitions = {
    collection_requested: ['collection_approved', 'collection_failed'],
    collection_approved: ['pickup_assigned', 'collection_failed'],
    pickup_assigned: ['pickup_assigned', 'picked_up', 'collection_failed'],
    picked_up: ['received_at_admin'],
    collection_failed: ['collection_requested'],
  };

  let newAssignment = null;
  const previousAssignmentId = book.collectionAssignment;

  if (approvalStatus !== undefined) {
    if (!approvalTransitions[book.approvalStatus]?.includes(approvalStatus)) {
      res.status(400);
      throw new Error('Invalid book approval status transition');
    }
    book.approvalStatus = approvalStatus;
    book.approvalNotes = String(note).trim();
    book.collectionStatus = approvalStatus === 'approved' ? 'collection_requested' : 'not_requested';
    book.isActive = false;
    book.collectionHistory.push({
      status: book.collectionStatus,
      updatedBy: req.user._id,
      note: String(note).trim(),
    });
  } else if (collectionStatus !== undefined) {
    if (!collectionTransitions[book.collectionStatus]?.includes(collectionStatus)) {
      res.status(400);
      throw new Error('Invalid book collection status transition');
    }
    if (book.approvalStatus !== 'approved') {
      res.status(400);
      throw new Error('Only approved books can enter collection');
    }
    if (collectionStatus === 'pickup_assigned') {
      if (!requestedPerson) {
        res.status(400);
        throw new Error('Select an available delivery person for this collection');
      }
      const currentAssignment = book.collectionAssignment
        ? await DeliveryAssignment.findOne({ _id: book.collectionAssignment, status: 'active' })
        : null;
      if (currentAssignment && currentAssignment.person.toString() !== requestedPerson.toString()) {
        newAssignment = await reassign({
          assignmentId: currentAssignment._id,
          personId: requestedPerson,
          assignedBy: req.user._id,
        });
        book.collectionPerson = requestedPerson;
        book.collectionAssignment = newAssignment._id;
      } else if (!currentAssignment) {
        newAssignment = await createAssignment({
          personId: requestedPerson,
          taskType: 'collection',
          taskId: book._id,
          assignedBy: req.user._id,
        });
        book.collectionPerson = requestedPerson;
        book.collectionAssignment = newAssignment._id;
      } else {
        book.collectionPerson = requestedPerson;
      }
    }
    book.collectionStatus = collectionStatus;
    if (collectionStatus === 'received_at_admin') book.isActive = true;
    if (collectionStatus === 'collection_failed') book.isActive = false;
    book.collectionHistory.push({
      status: collectionStatus,
      updatedBy: req.user._id,
      note: String(note).trim(),
    });
    if (['received_at_admin', 'collection_failed'].includes(collectionStatus)) {
      book.collectionPerson = collectionStatus === 'received_at_admin' ? book.collectionPerson : null;
      book.collectionAssignment = collectionStatus === 'received_at_admin' ? book.collectionAssignment : null;
    }
  } else {
    res.status(400);
    throw new Error('An approval or collection status is required');
  }

  try {
    await book.save();
  } catch (error) {
    if (newAssignment) await closeAssignment(newAssignment._id, 'cancelled');
    throw error;
  }
  if (
    previousAssignmentId &&
    previousAssignmentId.toString() !== book.collectionAssignment?.toString()
  ) {
    await closeAssignment(previousAssignmentId, 'reassigned');
  }
  if (['received_at_admin', 'collection_failed'].includes(collectionStatus)) {
    await closeAssignment(book.collectionAssignment || previousAssignmentId, collectionStatus === 'received_at_admin' ? 'completed' : 'cancelled');
  }
  await book.populate('category', 'name slug');
  await book.populate('seller', 'name email phone');
  await book.populate('collectionPerson', 'name email phone');
  await book.populate('collectionAssignment');
  res.json({ success: true, book });
});

module.exports = {
  getBooks,
  getFeaturedBooks,
  getBook,
  createBook,
  updateBook,
  deleteBook,
  getAdminBooks,
  updateBookWorkflow,
  uploadBookCover,
};
