const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Book = require('../models/Book');
const Cart = require('../models/Cart');
const { createAssignment, reassign, closeAssignment } = require('../services/deliveryAssignmentService');
const { publishedBookQuery, isBookPublished } = require('../utils/bookAvailability');

const DELIVERY_STATUS_TO_ORDER_STATUS = {
  order_placed: 'pending',
  order_confirmed: 'processing',
  ready_for_delivery: 'processing',
  delivery_boy_assigned: 'processing',
  out_for_delivery: 'shipped',
  delivered: 'delivered',
  delivery_failed: 'processing',
  returned: 'processing',
  cancelled: 'cancelled',
};

// @desc    Create order
// @route   POST /api/orders
// @access  Private
const createOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, paymentMethod, items } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    res.status(400);
    throw new Error('No order items');
  }

  const requestedQuantities = new Map();
  for (const item of items) {
    if (
      !item ||
      !mongoose.Types.ObjectId.isValid(item.book) ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1
    ) {
      res.status(400);
      throw new Error('Each order item must have a valid book and positive whole-number quantity');
    }
    const bookId = String(item.book);
    requestedQuantities.set(
      bookId,
      (requestedQuantities.get(bookId) || 0) + item.quantity
    );
  }

  const session = await mongoose.startSession();
  let order;
  try {
    await session.withTransaction(async () => {
      const orderItems = [];
      let itemsPrice = 0;

      for (const [bookId, quantity] of requestedQuantities) {
        const book = await Book.findOneAndUpdate(
          { _id: bookId, ...publishedBookQuery, stock: { $gte: quantity } },
          { $inc: { stock: -quantity } },
          { new: true, session }
        );
        if (!book) {
          const existingBook = await Book.findById(bookId).session(session);
          if (!isBookPublished(existingBook)) {
            res.status(404);
            throw new Error('A book in this order is no longer available for purchase');
          }
          res.status(400);
          throw new Error(`Insufficient stock for "${existingBook.title}". Available: ${existingBook.stock}`);
        }

        const price = book.discountedPrice || book.price;
        orderItems.push({
          book: book._id,
          seller: book.seller || null,
          title: book.title,
          author: book.author,
          condition: book.condition || 'good',
          coverImage: book.coverImage,
          price,
          quantity,
        });
        itemsPrice += price * quantity;
      }

      const shippingPrice = itemsPrice > 500 ? 0 : 49;
      const taxPrice = Math.round(itemsPrice * 0.05);
      const totalPrice = itemsPrice + shippingPrice + taxPrice;
      const [createdOrder] = await Order.create([{
        user: req.user._id,
        items: orderItems,
        shippingAddress,
        paymentMethod: paymentMethod || 'cod',
        paymentStatus: 'pending',
        isPaid: false,
        deliveryStatus: 'order_placed',
        deliveryHistory: [{
          status: 'order_placed',
          updatedBy: req.user._id,
          note: 'Order placed by customer',
        }],
        itemsPrice,
        shippingPrice,
        taxPrice,
        totalPrice,
      }], { session });

      await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } }, { session });
      order = createdOrder;
    });
  } finally {
    await session.endSession();
  }

  res.status(201).json({ success: true, order });
});

// @desc    Complete a simulated payment
// @route   PUT /api/orders/:id/pay
// @access  Private
const completeDemoPayment = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  if (order.user.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('Not authorized');
  }

  if (order.deliveryStatus === 'cancelled' || order.orderStatus === 'cancelled') {
    res.status(400);
    throw new Error('This order has already been cancelled');
  }

  if (order.paymentMethod === 'cod') {
    res.status(400);
    throw new Error('Cash on Delivery orders do not require online payment');
  }

  if (order.paymentStatus !== 'paid') {
    order.paymentStatus = 'paid';
    order.isPaid = true;
    order.paidAt = Date.now();
    await order.save();
  }

  res.json({ success: true, order });
});

// @desc    Get logged-in user's orders
// @route   GET /api/orders
// @access  Private
const getMyOrders = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const total = await Order.countDocuments({ user: req.user._id });
  const orders = await Order.find({ user: req.user._id })
    .populate('deliveryBoy', 'name email phone')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  res.json({
    success: true,
    orders,
    total,
    pages: Math.ceil(total / limit),
    currentPage: page,
  });
});

// @desc    Get single order
// @route   GET /api/orders/:id
// @access  Private
const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate(
    'user',
    'name email'
  ).populate('deliveryBoy', 'name email phone');

  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  // Only owner or admin
  if (
    order.user._id.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    res.status(403);
    throw new Error('Not authorized');
  }

  res.json({ success: true, order });
});

// @desc    Cancel order
// @route   PUT /api/orders/:id/cancel
// @access  Private
const cancelOrder = asyncHandler(async (req, res) => {
  const session = await mongoose.startSession();
  let order;
  let cancelledAssignmentId;
  try {
    await session.withTransaction(async () => {
      order = await Order.findById(req.params.id).session(session);
      if (!order) {
        res.status(404);
        throw new Error('Order not found');
      }

      if (order.user.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('Not authorized');
      }

      if (order.deliveryStatus === 'cancelled' || order.orderStatus === 'cancelled') {
        res.status(400);
        throw new Error('This order has already been cancelled');
      }

      if (['out_for_delivery', 'delivered', 'returned'].includes(order.deliveryStatus || order.orderStatus)) {
        res.status(400);
        throw new Error('Cannot cancel an order that has been shipped or delivered');
      }

      order.orderStatus = 'cancelled';
      order.deliveryStatus = 'cancelled';
      order.deliveryHistory.push({
        status: 'cancelled',
        updatedBy: req.user._id,
        note: 'Order cancelled by customer',
      });
      order.deliveryBoy = null;
      cancelledAssignmentId = order.deliveryAssignment;
      order.deliveryAssignment = null;
      await order.save({ session });

      for (const item of order.items) {
        await Book.updateOne(
          { _id: item.book },
          { $inc: { stock: item.quantity } },
          { session }
        );
      }
    });
  } finally {
    await session.endSession();
  }

  await closeAssignment(cancelledAssignmentId, 'cancelled');
  res.json({ success: true, order });
});

// @desc    Admin: get all orders
// @route   GET /api/admin/orders
// @access  Admin
const getAllOrders = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  let query = {};
  if (req.query.status) query.deliveryStatus = req.query.status;

  const total = await Order.countDocuments(query);
  const orders = await Order.find(query)
    .populate('user', 'name email')
    .populate('deliveryBoy', 'name email phone')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  res.json({
    success: true,
    orders,
    total,
    pages: Math.ceil(total / limit),
    currentPage: page,
  });
});

// @desc    Admin: update order status
// @route   PUT /api/admin/orders/:id
// @access  Admin
const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  const { deliveryStatus, deliveryBoy: deliveryBoyId, note = '' } = req.body;
  const previousAssignmentId = order.deliveryAssignment;
  let newAssignment = null;
  const transitions = {
    order_placed: ['order_confirmed'],
    order_confirmed: ['ready_for_delivery'],
    ready_for_delivery: ['delivery_boy_assigned'],
    delivery_failed: ['ready_for_delivery', 'delivery_boy_assigned'],
    delivery_boy_assigned: ['delivery_boy_assigned', 'ready_for_delivery'],
    delivered: ['returned'],
  };
  if (!deliveryStatus) {
    res.status(400);
    throw new Error('A delivery status is required');
  }
  if (!transitions[order.deliveryStatus]?.includes(deliveryStatus)) {
    res.status(400);
    throw new Error('Invalid delivery status transition');
  }

  if (deliveryStatus === 'delivery_boy_assigned') {
    if (!deliveryBoyId) {
      res.status(400);
      throw new Error('Select a delivery boy before assigning this order');
    }
    const currentAssignment = previousAssignmentId
      ? await DeliveryAssignment.findOne({ _id: previousAssignmentId, status: 'active' })
      : null;
    if (currentAssignment && currentAssignment.person.toString() !== deliveryBoyId.toString()) {
      newAssignment = await reassign({
        assignmentId: currentAssignment._id,
        personId: deliveryBoyId,
        assignedBy: req.user._id,
      });
      order.deliveryBoy = deliveryBoyId;
      order.deliveryAssignment = newAssignment._id;
    } else if (!currentAssignment) {
      newAssignment = await createAssignment({
        personId: deliveryBoyId,
        taskType: 'delivery',
        taskId: order._id,
        assignedBy: req.user._id,
      });
      order.deliveryBoy = deliveryBoyId;
      order.deliveryAssignment = newAssignment._id;
    } else {
      order.deliveryBoy = deliveryBoyId;
    }
  } else if (deliveryStatus === 'ready_for_delivery') {
    order.deliveryBoy = null;
    order.deliveryAssignment = null;
  }

  order.deliveryStatus = deliveryStatus;
  order.orderStatus = DELIVERY_STATUS_TO_ORDER_STATUS[deliveryStatus];
  order.deliveryHistory.push({
    status: deliveryStatus,
    updatedBy: req.user._id,
    note: String(note).trim(),
  });
  if (req.body.paymentStatus) order.paymentStatus = req.body.paymentStatus;
  try {
    await order.save();
  } catch (error) {
    if (newAssignment) await closeAssignment(newAssignment._id, 'cancelled');
    throw error;
  }
  if (
    previousAssignmentId &&
    previousAssignmentId.toString() !== order.deliveryAssignment?.toString()
  ) {
    await closeAssignment(previousAssignmentId, 'reassigned');
  }
  if (deliveryStatus === 'ready_for_delivery') {
    await closeAssignment(previousAssignmentId, 'reassigned');
  }
  if (deliveryStatus === 'delivered') {
    await closeAssignment(order.deliveryAssignment || previousAssignmentId, 'completed');
  }
  await order.populate('user', 'name email');
  await order.populate('deliveryBoy', 'name email phone');
  res.json({ success: true, order });
});

const getDeliveryOrders = asyncHandler(async (req, res) => {
  const query = { deliveryBoy: req.user._id };
  if (req.query.status) query.deliveryStatus = req.query.status;
  const orders = await Order.find(query)
    .populate('user', 'name email')
    .sort({ updatedAt: -1 })
    .limit(100)
    .lean();
  res.json({ success: true, orders });
});

const updateDeliveryStatus = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, deliveryBoy: req.user._id });
  if (!order) {
    res.status(404);
    throw new Error('Assigned order not found');
  }

  const allowedNext = {
    delivery_boy_assigned: ['out_for_delivery'],
    out_for_delivery: ['delivered', 'delivery_failed'],
  };
  if (!allowedNext[order.deliveryStatus]?.includes(req.body.deliveryStatus)) {
    res.status(400);
    throw new Error('Invalid delivery status transition');
  }

  order.deliveryStatus = req.body.deliveryStatus;
  order.orderStatus = DELIVERY_STATUS_TO_ORDER_STATUS[req.body.deliveryStatus];
  order.deliveryHistory.push({
    status: req.body.deliveryStatus,
    updatedBy: req.user._id,
    note: String(req.body.note || '').trim(),
  });
  if (req.body.deliveryStatus === 'delivered') {
    order.isDelivered = true;
    order.deliveredAt = Date.now();
    if (order.paymentMethod === 'cod') {
      order.paymentStatus = 'paid';
      order.isPaid = true;
      order.paidAt = Date.now();
    }
  }
  await order.save();
  if (req.body.deliveryStatus === 'delivered' || req.body.deliveryStatus === 'delivery_failed') {
    await closeAssignment(order.deliveryAssignment, req.body.deliveryStatus === 'delivered' ? 'completed' : 'cancelled');
  }
  res.json({ success: true, order });
});

module.exports = {
  createOrder,
  completeDemoPayment,
  getMyOrders,
  getOrder,
  cancelOrder,
  getAllOrders,
  updateOrderStatus,
  getDeliveryOrders,
  updateDeliveryStatus,
};
