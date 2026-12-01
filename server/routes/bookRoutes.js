const express = require('express');
const router = express.Router();
const {
  getBooks,
  getFeaturedBooks,
  getBook,
  createBook,
  updateBook,
  deleteBook,
  uploadBookCover,
} = require('../controllers/bookController');
const { protect, adminOrSeller } = require('../middleware/authMiddleware');
const imageUpload = require('../middleware/bookImageUpload');

router.get('/featured', getFeaturedBooks);
router.post('/images', protect, adminOrSeller, imageUpload.single('cover'), uploadBookCover);
router.route('/').get(getBooks).post(protect, adminOrSeller, createBook);
router
  .route('/:id')
  .get(getBook)
  .put(protect, adminOrSeller, updateBook)
  .delete(protect, adminOrSeller, deleteBook);

module.exports = router;
