const asyncHandler = require('express-async-handler');
const Book = require('../models/Book');
const Order = require('../models/Order');

const getSellerStats = asyncHandler(async (req, res) => {
  const sellerId = req.user._id;
  const [
    totalBooks,
    activeBooks,
    lowStockCount,
    lowStockBooks,
    orderSummary,
    monthlySales,
  ] = await Promise.all([
    Book.countDocuments({ seller: sellerId }),
    Book.countDocuments({ seller: sellerId, isActive: true }),
    Book.countDocuments({ seller: sellerId, stock: { $lte: 5 }, isActive: true }),
    Book.find({ seller: sellerId, stock: { $lte: 5 }, isActive: true })
      .select('title author stock coverImage')
      .sort({ stock: 1 })
      .limit(5)
      .lean(),
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'cancelled' } } },
      { $unwind: '$items' },
      { $match: { 'items.seller': sellerId } },
      {
        $group: {
          _id: null,
          totalOrders: { $addToSet: '$_id' },
          revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
        },
      },
      {
        $project: {
          _id: 0,
          totalOrders: { $size: '$totalOrders' },
          revenue: 1,
        },
      },
    ]),
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'cancelled' } } },
      { $unwind: '$items' },
      { $match: { 'items.seller': sellerId } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
          orders: { $addToSet: '$_id' },
        },
      },
      {
        $project: {
          year: '$_id.year',
          month: '$_id.month',
          revenue: 1,
          orders: { $size: '$orders' },
        },
      },
      { $sort: { year: 1, month: 1 } },
    ]),
  ]);

  const summary = orderSummary[0] || { totalOrders: 0, revenue: 0 };
  res.json({
    success: true,
    stats: {
      totalBooks,
      activeBooks,
      totalOrders: summary.totalOrders,
      totalRevenue: summary.revenue,
    },
    lowStockCount,
    lowStockBooks,
    monthlySales,
  });
});

const getSellerBooks = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  await Book.updateMany(
    {
      seller: req.user._id,
      approvalStatus: 'pending_approval',
      collectionStatus: 'not_requested',
      isActive: false,
    },
    {
      $set: {
        approvalStatus: 'approved',
        collectionStatus: 'received_at_admin',
        isActive: true,
      },
      $push: {
        collectionHistory: {
          status: 'received_at_admin',
          updatedBy: req.user._id,
          note: 'Published when seller inventory was opened',
        },
      },
    }
  );
  const query = { seller: req.user._id };
  if (req.query.search) {
    const search = String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { author: { $regex: search, $options: 'i' } },
    ];
  }

  const total = await Book.countDocuments(query);
  const books = await Book.find(query)
    .populate('category', 'name slug')
    .sort({ updatedAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  res.json({
    success: true,
    books,
    total,
    pages: Math.ceil(total / limit),
    currentPage: page,
  });
});

const getSellerOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const query = { 'items.seller': req.user._id };
  if (req.query.status) query.deliveryStatus = req.query.status;

  const total = await Order.countDocuments(query);
  const orders = await Order.find(query)
    .populate('user', 'name')
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();
  const sellerOrders = orders.map((order) => {
    const items = order.items.filter(
      (item) => item.seller?.toString() === req.user._id.toString()
    );
    return {
      ...order,
      items,
      sellerTotal: items.reduce((totalPrice, item) => totalPrice + item.price * item.quantity, 0),
    };
  });

  res.json({
    success: true,
    orders: sellerOrders,
    total,
    pages: Math.ceil(total / limit),
    currentPage: page,
  });
});

module.exports = {
  getSellerStats,
  getSellerBooks,
  getSellerOrders,
};
