const express = require('express');
const router = express.Router();
const {
  createOrder,
  completeDemoPayment,
  getMyOrders,
  getOrder,
  cancelOrder,
} = require('../controllers/orderController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);
router.route('/').get(getMyOrders).post(createOrder);
router.put('/:id/pay', completeDemoPayment);
router.route('/:id').get(getOrder);
router.put('/:id/cancel', cancelOrder);

module.exports = router;
