const express = require('express');
const {
  getSellerStats,
  getSellerBooks,
  getSellerOrders,
} = require('../controllers/sellerController');
const { protect, seller } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, seller);
router.get('/stats', getSellerStats);
router.get('/books', getSellerBooks);
router.get('/orders', getSellerOrders);

module.exports = router;
