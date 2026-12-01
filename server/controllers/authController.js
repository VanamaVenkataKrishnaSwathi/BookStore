const asyncHandler = require('express-async-handler');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE,
  });
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  const userExists = await User.findOne({ email: normalizedEmail }).select('+password');
  let user;
  let restored = false;
  if (userExists) {
    if (!userExists.deletedAt) {
      res.status(400);
      throw new Error('User already exists with this email');
    }
    if (userExists.role === 'delivery_boy') {
      res.status(400);
      throw new Error('Contact the administrator to restore this delivery account');
    }

    userExists.name = name;
    userExists.password = password;
    userExists.isActive = true;
    userExists.deletedAt = null;
    user = await userExists.save();
    restored = true;
  } else {
    user = await User.create({
      name,
      email: normalizedEmail,
      password,
      role: role === 'seller' ? 'seller' : 'customer',
    });
  }

  res.status(201).json({
    success: true,
    restored,
    token: generateToken(user._id),
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      address: user.address,
    },
  });
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error('Please provide email and password');
  }

  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    res.status(401);
    throw new Error('Invalid email or password');
  }
  if (user.deletedAt) {
    res.status(401);
    throw new Error('This account was removed. Register again with the same email to restore it.');
  }
  if (!(await user.matchPassword(password))) {
    res.status(401);
    throw new Error('Invalid email or password');
  }

  if (!user.isActive) {
    res.status(401);
    throw new Error('Account has been deactivated');
  }

  res.json({
    success: true,
    token: generateToken(user._id),
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      phone: user.phone,
      address: user.address,
    },
  });
});

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  res.json({
    success: true,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      phone: user.phone,
      address: user.address,
      createdAt: user.createdAt,
    },
  });
});

module.exports = { register, login, getMe };
