const jwt = require('jsonwebtoken');
const asyncHandler = require('express-async-handler');
const User = require('../models/User');

// Verify JWT token
const protect = asyncHandler(async (req, res, next) => {
  const authorization = req.headers.authorization;
  if (!authorization || !authorization.startsWith('Bearer ')) {
    res.status(401);
    throw new Error('Not authorized, no token');
  }

  let decoded;
  try {
    const token = authorization.split(' ')[1];
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    res.status(401);
    throw new Error('Not authorized, token failed');
  }

  req.user = await User.findById(decoded.id).select('-password');
  if (!req.user) {
    res.status(401);
    throw new Error('User not found');
  }
  if (req.user.deletedAt) {
    res.status(401);
    throw new Error('This account was removed. Register again with the same email to restore it.');
  }
  if (!req.user.isActive) {
    res.status(401);
    throw new Error('Account has been deactivated');
  }
  next();
});

// Admin only
const admin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403);
    throw new Error('Not authorized as admin');
  }
};

// Admin or Seller
const adminOrSeller = (req, res, next) => {
  if (req.user && (req.user.role === 'admin' || req.user.role === 'seller')) {
    next();
  } else {
    res.status(403);
    throw new Error('Not authorized');
  }
};

const seller = (req, res, next) => {
  if (req.user && req.user.role === 'seller') {
    next();
  } else {
    res.status(403);
    throw new Error('Not authorized as seller');
  }
};

const deliveryBoy = (req, res, next) => {
  if (req.user && req.user.role === 'delivery_boy') {
    next();
  } else {
    res.status(403);
    throw new Error('Not authorized as delivery staff');
  }
};

module.exports = { protect, admin, adminOrSeller, seller, deliveryBoy };
