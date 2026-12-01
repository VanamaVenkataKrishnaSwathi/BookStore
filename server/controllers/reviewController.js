const asyncHandler = require('express-async-handler');
const Review = require('../models/Review');
const Order = require('../models/Order');

// @desc    Get reviews for a book
// @route   GET /api/reviews/book/:bookId
// @access  Public
const getBookReviews = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const total = await Review.countDocuments({ book: req.params.bookId });
  const reviews = await Review.find({ book: req.params.bookId })
    .populate('user', 'name avatar')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  res.json({
    success: true,
    reviews,
    total,
    pages: Math.ceil(total / limit),
    currentPage: page,
  });
});

// @desc    Create review
// @route   POST /api/reviews
// @access  Private
const createReview = asyncHandler(async (req, res) => {
  const { book, rating, title, comment, order } = req.body;

  // Check for existing review
  const existing = await Review.findOne({ user: req.user._id, book });
  if (existing) {
    res.status(400);
    throw new Error('You have already reviewed this book');
  }

  const review = await Review.create({
    user: req.user._id,
    book,
    order,
    rating,
    title,
    comment,
  });

  await review.populate('user', 'name avatar');

  res.status(201).json({ success: true, review });
});

// @desc    Delete review
// @route   DELETE /api/reviews/:id
// @access  Private (owner or admin)
const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    res.status(404);
    throw new Error('Review not found');
  }

  if (
    review.user.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    res.status(403);
    throw new Error('Not authorized');
  }

  await review.remove();
  res.json({ success: true, message: 'Review removed' });
});

module.exports = { getBookReviews, createReview, deleteReview };
