const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Book title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    author: {
      type: String,
      required: [true, 'Author is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    genre: {
      type: String,
      required: [true, 'Genre is required'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    approvalStatus: {
      type: String,
      enum: ['pending_approval', 'approved', 'rejected'],
      default: 'approved',
      index: true,
    },
    approvalNotes: {
      type: String,
      default: '',
    },
    collectionStatus: {
      type: String,
      enum: [
        'not_requested',
        'collection_requested',
        'collection_approved',
        'pickup_assigned',
        'picked_up',
        'received_at_admin',
        'collection_failed',
      ],
      default: 'received_at_admin',
      index: true,
    },
    collectionHistory: [{
      _id: false,
      status: { type: String, required: true },
      updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
      note: { type: String, default: '' },
      updatedAt: { type: Date, default: Date.now },
    }],
    collectionPerson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    collectionAssignment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DeliveryAssignment',
      default: null,
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    discountedPrice: {
      type: Number,
      default: null,
    },
    coverImage: {
      type: String,
      required: [true, 'Cover image is required'],
    },
    isbn: {
      type: String,
      unique: true,
      sparse: true,
    },
    condition: {
      type: String,
      enum: ['new', 'like_new', 'good', 'acceptable'],
      default: 'good',
    },
    publisher: {
      type: String,
      default: '',
    },
    publishedDate: {
      type: Date,
      default: null,
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    numReviews: {
      type: Number,
      default: 0,
    },
    stock: {
      type: Number,
      required: [true, 'Stock is required'],
      min: [0, 'Stock cannot be negative'],
      default: 0,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    pages: {
      type: Number,
      default: null,
    },
    language: {
      type: String,
      default: 'English',
    },
  },
  { timestamps: true }
);

// Text index for search
bookSchema.index({ title: 'text', author: 'text', description: 'text' });

module.exports = mongoose.model('Book', bookSchema);
