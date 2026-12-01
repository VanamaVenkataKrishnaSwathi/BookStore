const express = require('express');
const {
  getDeliveryOrders,
  updateDeliveryStatus,
} = require('../controllers/orderController');
const { protect, deliveryBoy } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, deliveryBoy);
router.get('/orders', getDeliveryOrders);
router.put('/orders/:id/status', updateDeliveryStatus);

module.exports = router;
