const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const Book = require('../models/Book');
const Order = require('../models/Order');
const Review = require('../models/Review');
const DeliveryAssignment = require('../models/DeliveryAssignment');
const { clearStaleAssignmentLock } = require('../services/deliveryAssignmentService');

// @desc    Get dashboard stats
// @route   GET /api/admin/stats
// @access  Admin
const getDashboardStats = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    totalSellers,
    totalBooks,
    totalOrders,
    pendingApprovals,
    collectionQueue,
    ordersToConfirm,
    ordersAwaitingAssignment,
    revenueResult,
    lowStockBooks,
    recentOrders,
    ordersByStatus,
  ] = await Promise.all([
    User.countDocuments({ role: 'customer', deletedAt: null }),
    User.countDocuments({ role: 'seller', deletedAt: null }),
    Book.countDocuments({ isActive: true }),
    Order.countDocuments(),
    Book.countDocuments({ approvalStatus: 'pending_approval' }),
    Book.countDocuments({
      collectionStatus: {
        $in: ['collection_requested', 'collection_approved', 'pickup_assigned', 'picked_up', 'collection_failed'],
      },
    }),
    Order.countDocuments({ deliveryStatus: 'order_placed' }),
    Order.countDocuments({ deliveryStatus: { $in: ['ready_for_delivery', 'delivery_failed'] } }),
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'cancelled' } } },
      { $group: { _id: null, total: { $sum: '$totalPrice' } } },
    ]),
    Book.find({ stock: { $lte: 5 }, isActive: true })
      .select('title author stock coverImage')
      .limit(5)
      .lean(),
    Order.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Order.aggregate([
      { $group: { _id: '$deliveryStatus', count: { $sum: 1 } } },
    ]),
  ]);

  // Monthly revenue for chart (last 6 months)
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);

  const monthlySales = await Order.aggregate([
    {
      $match: {
        createdAt: { $gte: sixMonthsAgo },
        orderStatus: { $ne: 'cancelled' },
      },
    },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
        },
        revenue: { $sum: '$totalPrice' },
        orders: { $sum: 1 },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
  ]);

  res.json({
    success: true,
    stats: {
      totalUsers,
      totalSellers,
      totalBooks,
      totalOrders,
      pendingApprovals,
      collectionQueue,
      ordersToConfirm,
      ordersAwaitingAssignment,
      totalRevenue: revenueResult[0]?.total || 0,
    },
    lowStockBooks,
    recentOrders,
    ordersByStatus,
    monthlySales,
  });
});

// @desc    Admin: get all users
// @route   GET /api/admin/users
// @access  Admin
const getAllUsers = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  const query = { deletedAt: null };
  if (req.query.search) {
    const search = String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { phone: { $regex: search, $options: 'i' } },
    ];
  }
  if (req.query.role) query.role = req.query.role;
  if (req.query.isActive === 'true') query.isActive = true;
  if (req.query.isActive === 'false') query.isActive = false;

  const total = await User.countDocuments(query);
  const users = await User.find(query)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  res.json({
    success: true,
    users,
    total,
    pages: Math.ceil(total / limit),
    currentPage: page,
  });
});

// @desc    Admin: update user
// @route   PUT /api/admin/users/:id
// @access  Admin
const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, deletedAt: null });
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }
  const updates = {};
  if (req.body.role !== undefined) updates.role = req.body.role;
  if (req.body.isActive !== undefined) {
    if (typeof req.body.isActive !== 'boolean') {
      res.status(400);
      throw new Error('isActive must be a boolean');
    }
    updates.isActive = req.body.isActive;
  }
  if (user.role === 'admin' && (
    updates.isActive === false ||
    (updates.role !== undefined && updates.role !== 'admin')
  )) {
    res.status(403);
    throw new Error('Admin accounts cannot be deactivated or changed to another role here');
  }
  const sellerWillLoseAccess = user.role === 'seller' && (
    (updates.role !== undefined && updates.role !== 'seller') ||
    updates.isActive === false
  );
  if (sellerWillLoseAccess) {
    const activeSellerOrder = await Order.exists({
      'items.seller': user._id,
      deliveryStatus: { $nin: ['delivered', 'cancelled', 'returned'] },
    });
    if (activeSellerOrder) {
      res.status(409);
      throw new Error('Complete or resolve this seller\'s active orders before changing their account status');
    }
  }
  if (user.role === 'delivery_boy' && (
    (updates.role !== undefined && updates.role !== 'delivery_boy') ||
    updates.isActive === false
  )) {
    await clearStaleAssignmentLock(user._id);
    const [activeAssignment, untrackedCollection, untrackedDelivery] = await Promise.all([
      DeliveryAssignment.exists({ person: user._id, status: 'active' }),
      Book.exists({
        collectionPerson: user._id,
        collectionAssignment: null,
        collectionStatus: { $in: ['pickup_assigned', 'picked_up'] },
      }),
      Order.exists({
        deliveryBoy: user._id,
        deliveryAssignment: null,
        deliveryStatus: { $in: ['delivery_boy_assigned', 'out_for_delivery'] },
      }),
    ]);
    if (activeAssignment || untrackedCollection || untrackedDelivery) {
      res.status(409);
      throw new Error('Reassign or complete the active task before changing this delivery person status');
    }
    const result = await User.findOneAndUpdate(
      { _id: user._id, role: 'delivery_boy', deletedAt: null, activeDeliveryAssignment: null },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!result) {
      res.status(409);
      throw new Error('This delivery person received an assignment; update their status after the task is complete');
    }
    res.json({ success: true, user: result });
    return;
  }
  Object.assign(user, updates);
  await user.save();
  if (sellerWillLoseAccess) {
    await Book.updateMany(
      { seller: user._id, isActive: true },
      { $set: { isActive: false } }
    );
  }
  res.json({
    success: true,
    user,
    message: sellerWillLoseAccess
      ? 'Seller account updated. Active listings have been paused.'
      : 'Account updated successfully.',
  });
});

// @desc    Admin: remove a user while retaining their history
// @route   DELETE /api/admin/users/:id
// @access  Admin
const removeUser = asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, deletedAt: null });
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }
  if (!['customer', 'seller', 'delivery_boy'].includes(user.role)) {
    res.status(403);
    throw new Error('This account type cannot be removed here');
  }

  if (user.role === 'delivery_boy') {
    await clearStaleAssignmentLock(user._id);
    const [activeAssignment, untrackedCollection, untrackedDelivery] = await Promise.all([
      DeliveryAssignment.exists({ person: user._id, status: 'active' }),
      Book.exists({
        collectionPerson: user._id,
        collectionAssignment: null,
        collectionStatus: { $in: ['pickup_assigned', 'picked_up'] },
      }),
      Order.exists({
        deliveryBoy: user._id,
        deliveryAssignment: null,
        deliveryStatus: { $in: ['delivery_boy_assigned', 'out_for_delivery'] },
      }),
    ]);
    if (activeAssignment || untrackedCollection || untrackedDelivery) {
      res.status(409);
      throw new Error('Reassign or complete the active task before removing this delivery person');
    }
  }

  if (user.role === 'seller') {
    const activeSellerOrder = await Order.exists({
      'items.seller': user._id,
      deliveryStatus: { $nin: ['delivered', 'cancelled', 'returned'] },
    });
    if (activeSellerOrder) {
      res.status(409);
      throw new Error('Complete or resolve this seller\'s active orders before removing their account');
    }
    await Book.updateMany(
      { seller: user._id, isActive: true },
      { $set: { isActive: false } }
    );
  }

  const removedUser = await User.findOneAndUpdate(
    {
      _id: user._id,
      deletedAt: null,
      ...(user.role === 'delivery_boy' ? { activeDeliveryAssignment: null } : {}),
    },
    { $set: { deletedAt: new Date(), isActive: false } },
    { new: true }
  );
  if (!removedUser) {
    res.status(409);
    throw new Error('This user was already removed');
  }

  res.json({
    success: true,
    message: user.role === 'delivery_boy'
      ? 'Delivery person removed. Add them again with the same email to restore their account.'
      : 'User removed. They can register again with the same email to restore their account.',
  });
});

const DELIVERY_PERSON_FIELDS = [
  'name',
  'email',
  'phone',
  'address',
  'vehicleDetails',
  'emergencyContact',
];

const serializeDeliveryPerson = (person, assignment) => ({
  _id: person._id,
  name: person.name,
  email: person.email,
  phone: person.phone,
  address: person.address,
  vehicleDetails: person.vehicleDetails,
  emergencyContact: person.emergencyContact,
  isActive: person.isActive,
  availability: !person.isActive ? 'inactive' : assignment || person.activeDeliveryAssignment ? 'busy' : 'available',
  activeAssignment: assignment || null,
  createdAt: person.createdAt,
});

const getDeliveryPersonnel = asyncHandler(async (req, res) => {
  const query = { role: 'delivery_boy', deletedAt: null };
  if (req.query.search) {
    const search = String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { phone: { $regex: search, $options: 'i' } },
    ];
  }
  if (req.query.isActive === 'true') query.isActive = true;
  if (req.query.isActive === 'false') query.isActive = false;

  const people = await User.find(query)
    .select('name email phone address vehicleDetails emergencyContact isActive createdAt +activeDeliveryAssignment')
    .sort({ createdAt: -1 })
    .lean();
  await Promise.all(people.map((person) => clearStaleAssignmentLock(person._id)));
  const activeAssignments = await DeliveryAssignment.find({
    person: { $in: people.map((person) => person._id) },
    status: 'active',
  })
    .populate('book', 'title collectionStatus seller')
    .populate('order', 'totalPrice deliveryStatus shippingAddress')
    .sort({ createdAt: -1 })
    .lean();
  const personIds = people.map((person) => person._id);
  const [untrackedBooks, untrackedOrders] = await Promise.all([
    Book.find({
      collectionPerson: { $in: personIds },
      collectionAssignment: null,
      collectionStatus: { $in: ['pickup_assigned', 'picked_up'] },
    }).select('title collectionStatus collectionPerson seller').populate('seller', 'name').lean(),
    Order.find({
      deliveryBoy: { $in: personIds },
      deliveryAssignment: null,
      deliveryStatus: { $in: ['delivery_boy_assigned', 'out_for_delivery'] },
    }).select('deliveryStatus deliveryBoy totalPrice').lean(),
  ]);
  const assignmentByPerson = new Map();
  activeAssignments.forEach((assignment) => assignmentByPerson.set(assignment.person.toString(), assignment));
  untrackedBooks.forEach((book) => assignmentByPerson.set(book.collectionPerson.toString(), {
    taskType: 'collection',
    status: 'active',
    book,
  }));
  untrackedOrders.forEach((order) => assignmentByPerson.set(order.deliveryBoy.toString(), {
    taskType: 'delivery',
    status: 'active',
    order,
  }));

  res.json({
    success: true,
    deliveryPersonnel: people.map((person) =>
      serializeDeliveryPerson(person, assignmentByPerson.get(person._id.toString()))
    ),
  });
});

const getAvailableDeliveryPersonnel = asyncHandler(async (req, res) => {
  const lockedPeople = await User.find({ deletedAt: null, activeDeliveryAssignment: { $ne: null } })
    .select('_id +activeDeliveryAssignment')
    .lean();
  await Promise.all(lockedPeople.map((person) => clearStaleAssignmentLock(person._id)));
  const activeAssignments = await DeliveryAssignment.find({ status: 'active' })
    .select('person')
    .lean();
  const [untrackedCollections, untrackedDeliveries] = await Promise.all([
    Book.distinct('collectionPerson', {
      collectionPerson: { $ne: null },
      collectionAssignment: null,
      collectionStatus: { $in: ['pickup_assigned', 'picked_up'] },
    }),
    Order.distinct('deliveryBoy', {
      deliveryBoy: { $ne: null },
      deliveryAssignment: null,
      deliveryStatus: { $in: ['delivery_boy_assigned', 'out_for_delivery'] },
    }),
  ]);
  const busyIds = [
    ...activeAssignments.map((assignment) => assignment.person),
    ...untrackedCollections,
    ...untrackedDeliveries,
  ];
  const people = await User.find({
    role: 'delivery_boy',
    deletedAt: null,
    isActive: true,
    _id: { $nin: busyIds },
    activeDeliveryAssignment: null,
  })
    .select('name email phone address vehicleDetails emergencyContact')
    .sort({ name: 1 })
    .lean();

  res.json({ success: true, deliveryPersonnel: people });
});

const createDeliveryPerson = asyncHandler(async (req, res) => {
  const { name, email, password, phone, address, vehicleDetails = '', emergencyContact = '' } = req.body;
  const requiredValues = [name, email, password, phone, address?.street, address?.city, address?.country];
  if (!requiredValues.every((value) => typeof value === 'string' && value.trim())) {
    res.status(400);
    throw new Error('Name, email, password, phone, street, city, and country are required');
  }
  const normalizedEmail = email.trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
    res.status(400);
    throw new Error('Enter a valid email address');
  }
  const existingUser = await User.findOne({ email: normalizedEmail }).select('+password');
  if (existingUser && existingUser.deletedAt && existingUser.role === 'delivery_boy') {
    existingUser.name = name.trim();
    existingUser.password = password;
    existingUser.phone = phone.trim();
    existingUser.address = {
      street: address.street.trim(),
      city: address.city.trim(),
      state: address.state?.trim() || '',
      zipCode: address.zipCode?.trim() || '',
      country: address.country.trim(),
    };
    existingUser.vehicleDetails = vehicleDetails;
    existingUser.emergencyContact = emergencyContact;
    existingUser.isActive = true;
    existingUser.deletedAt = null;
    const restoredPerson = await existingUser.save();
    res.json({
      success: true,
      deliveryPerson: serializeDeliveryPerson(restoredPerson.toObject(), null),
    });
    return;
  }
  if (existingUser) {
    res.status(409);
    throw new Error('An account with this email already exists');
  }

  let person;
  try {
    person = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      phone: phone.trim(),
      address: {
        street: address.street.trim(),
        city: address.city.trim(),
        state: address.state?.trim() || '',
        zipCode: address.zipCode?.trim() || '',
        country: address.country.trim(),
      },
      vehicleDetails,
      emergencyContact,
      role: 'delivery_boy',
      isActive: true,
    });
  } catch (error) {
    if (error.code === 11000) {
      res.status(409);
      throw new Error('An account with this email already exists');
    }
    throw error;
  }
  res.status(201).json({
    success: true,
    deliveryPerson: serializeDeliveryPerson(person.toObject(), null),
  });
});

const getDeliveryPerson = asyncHandler(async (req, res) => {
  const person = await User.findOne({ _id: req.params.id, role: 'delivery_boy', deletedAt: null })
    .select('name email phone address vehicleDetails emergencyContact isActive createdAt');
  if (!person) {
    res.status(404);
    throw new Error('Delivery person not found');
  }

  const assignments = await DeliveryAssignment.find({ person: person._id })
    .populate('book', 'title collectionStatus seller')
    .populate('order', 'totalPrice deliveryStatus shippingAddress')
    .populate('assignedBy', 'name email')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  const [untrackedBook, untrackedOrder] = await Promise.all([
    Book.findOne({
      collectionPerson: person._id,
      collectionAssignment: null,
      collectionStatus: { $in: ['pickup_assigned', 'picked_up'] },
    }).select('title collectionStatus collectionPerson seller').populate('seller', 'name').lean(),
    Order.findOne({
      deliveryBoy: person._id,
      deliveryAssignment: null,
      deliveryStatus: { $in: ['delivery_boy_assigned', 'out_for_delivery'] },
    }).select('deliveryStatus deliveryBoy totalPrice').lean(),
  ]);
  const activeAssignment = assignments.find((assignment) => assignment.status === 'active') ||
    (untrackedBook ? { taskType: 'collection', status: 'active', book: untrackedBook } : null) ||
    (untrackedOrder ? { taskType: 'delivery', status: 'active', order: untrackedOrder } : null);

  res.json({
    success: true,
    deliveryPerson: serializeDeliveryPerson(person.toObject(), activeAssignment),
    assignments: [
      ...assignments,
      ...(untrackedBook ? [{ taskType: 'collection', status: 'active', book: untrackedBook }] : []),
      ...(untrackedOrder ? [{ taskType: 'delivery', status: 'active', order: untrackedOrder }] : []),
    ],
  });
});

const updateDeliveryPerson = asyncHandler(async (req, res) => {
  const person = await User.findOne({ _id: req.params.id, role: 'delivery_boy', deletedAt: null });
  if (!person) {
    res.status(404);
    throw new Error('Delivery person not found');
  }
  if (req.body.isActive !== undefined && typeof req.body.isActive !== 'boolean') {
    res.status(400);
    throw new Error('isActive must be a boolean');
  }
  if (req.body.name !== undefined && !String(req.body.name).trim()) {
    res.status(400);
    throw new Error('Name cannot be empty');
  }
  if (req.body.name !== undefined) req.body.name = String(req.body.name).trim();
  if (req.body.phone !== undefined && !String(req.body.phone).trim()) {
    res.status(400);
    throw new Error('Phone number cannot be empty');
  }
  if (req.body.phone !== undefined) req.body.phone = String(req.body.phone).trim();
  if (req.body.address !== undefined && (
    typeof req.body.address?.street !== 'string' || !req.body.address.street.trim() ||
    typeof req.body.address?.city !== 'string' || !req.body.address.city.trim() ||
    typeof req.body.address?.country !== 'string' || !req.body.address.country.trim()
  )) {
    res.status(400);
    throw new Error('Street, city, and country are required');
  }
  if (req.body.address !== undefined) {
    req.body.address = {
      street: req.body.address.street.trim(),
      city: req.body.address.city.trim(),
      state: typeof req.body.address.state === 'string' ? req.body.address.state.trim() : '',
      zipCode: typeof req.body.address.zipCode === 'string' ? req.body.address.zipCode.trim() : '',
      country: req.body.address.country.trim(),
    };
  }
  if (req.body.email !== undefined) {
    const email = String(req.body.email).trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      res.status(400);
      throw new Error('Enter a valid email address');
    }
    if (await User.exists({ email, _id: { $ne: person._id } })) {
      res.status(409);
      throw new Error('An account with this email already exists');
    }
    req.body.email = email;
  }

  if (req.body.isActive === false) {
    await clearStaleAssignmentLock(person._id);
    const [activeAssignment, untrackedCollection, untrackedDelivery] = await Promise.all([
      DeliveryAssignment.exists({ person: person._id, status: 'active' }),
      Book.exists({
        collectionPerson: person._id,
        collectionAssignment: null,
        collectionStatus: { $in: ['pickup_assigned', 'picked_up'] },
      }),
      Order.exists({
        deliveryBoy: person._id,
        deliveryAssignment: null,
        deliveryStatus: { $in: ['delivery_boy_assigned', 'out_for_delivery'] },
      }),
    ]);
    if (activeAssignment || untrackedCollection || untrackedDelivery) {
      res.status(409);
      throw new Error('Reassign or complete the active task before deactivating this delivery person');
    }
    const deactivated = await User.findOneAndUpdate(
      { _id: person._id, role: 'delivery_boy', activeDeliveryAssignment: null },
      { $set: { isActive: false } },
      { new: true, runValidators: true }
    );
    if (!deactivated) {
      res.status(409);
      throw new Error('This delivery person received an assignment; reassign or complete it before deactivating');
    }
    person.isActive = false;
  } else if (req.body.isActive === true) {
    person.isActive = true;
  }

  const updates = Object.fromEntries(
    Object.entries(req.body).filter(([field]) => DELIVERY_PERSON_FIELDS.includes(field) && field !== 'isActive')
  );
  Object.assign(person, updates);
  try {
    await person.save();
  } catch (error) {
    if (error.code === 11000) {
      res.status(409);
      throw new Error('An account with this email already exists');
    }
    throw error;
  }

  const activeAssignment = await DeliveryAssignment.findOne({ person: person._id, status: 'active' })
    .populate('book', 'title collectionStatus seller')
    .populate('order', 'totalPrice deliveryStatus shippingAddress')
    .lean();
  res.json({
    success: true,
    deliveryPerson: serializeDeliveryPerson(person.toObject(), activeAssignment),
  });
});

module.exports = {
  getDashboardStats,
  getAllUsers,
  updateUser,
  removeUser,
  getDeliveryPersonnel,
  getAvailableDeliveryPersonnel,
  createDeliveryPerson,
  getDeliveryPerson,
  updateDeliveryPerson,
};
