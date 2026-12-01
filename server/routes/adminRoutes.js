const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getAllUsers,
  updateUser,
  removeUser,
  getDeliveryPersonnel,
  getAvailableDeliveryPersonnel,
  createDeliveryPerson,
  getDeliveryPerson,
  updateDeliveryPerson,
} = require('../controllers/adminController');
const { getAdminBooks, updateBookWorkflow } = require('../controllers/bookController');
const {
  getAllOrders,
  updateOrderStatus,
} = require('../controllers/orderController');
const { protect, admin } = require('../middleware/authMiddleware');

router.use(protect, admin);

router.get('/stats', getDashboardStats);
router.get('/books', getAdminBooks);
router.put('/books/:id/workflow', updateBookWorkflow);
router.get('/delivery-personnel/available', getAvailableDeliveryPersonnel);
router.route('/delivery-personnel').get(getDeliveryPersonnel).post(createDeliveryPerson);
router.route('/delivery-personnel/:id').get(getDeliveryPerson).put(updateDeliveryPerson).delete(removeUser);
router.route('/users').get(getAllUsers);
router.route('/users/:id').put(updateUser).delete(removeUser);
router.route('/orders').get(getAllOrders);
router.route('/orders/:id').put(updateOrderStatus);

module.exports = router;
