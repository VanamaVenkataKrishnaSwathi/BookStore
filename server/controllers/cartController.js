const asyncHandler = require('express-async-handler');
const Cart = require('../models/Cart');
const Book = require('../models/Book');
const { isBookPublished } = require('../utils/bookAvailability');

const isValidQuantity = (quantity) => Number.isInteger(quantity) && quantity > 0;
const getBookPrice = (book) => book.discountedPrice || book.price;

// @desc    Get user cart
// @route   GET /api/cart
// @access  Private
const getCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id }).populate(
    'items.book',
    'title author coverImage price discountedPrice stock isActive approvalStatus collectionStatus'
  );

  if (!cart) {
    return res.json({ success: true, cart: { items: [], totalPrice: 0 } });
  }

  let pricesChanged = false;
  for (const item of cart.items) {
    if (isBookPublished(item.book)) {
      const currentPrice = getBookPrice(item.book);
      if (item.price !== currentPrice) {
        item.price = currentPrice;
        pricesChanged = true;
      }
    }
  }
  if (pricesChanged) await cart.save();

  const totalPrice = cart.items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  res.json({ success: true, cart: { ...cart.toObject(), totalPrice } });
});

// @desc    Add item to cart
// @route   POST /api/cart
// @access  Private
const addToCart = asyncHandler(async (req, res) => {
  const { bookId, quantity = 1 } = req.body;

  if (!isValidQuantity(quantity)) {
    res.status(400);
    throw new Error('Quantity must be a positive whole number');
  }
  const book = await Book.findById(bookId);
  if (!isBookPublished(book)) {
    res.status(404);
    throw new Error('This book is not currently available for purchase');
  }

  if (book.stock < quantity) {
    res.status(400);
    throw new Error(`Only ${book.stock} copies available`);
  }

  let cart = await Cart.findOne({ user: req.user._id });

  if (!cart) {
    cart = await Cart.create({
      user: req.user._id,
      items: [{ book: bookId, quantity, price: getBookPrice(book) }],
    });
  } else {
    const existingItem = cart.items.find(
      (item) => item.book.toString() === bookId
    );

    if (existingItem) {
      const newQty = existingItem.quantity + quantity;
      if (newQty > book.stock) {
        res.status(400);
        throw new Error(`Cannot add more than ${book.stock} copies`);
      }
      existingItem.quantity = newQty;
      existingItem.price = getBookPrice(book);
    } else {
      cart.items.push({ book: bookId, quantity, price: getBookPrice(book) });
    }

    await cart.save();
  }

  await cart.populate(
    'items.book',
    'title author coverImage price discountedPrice stock isActive approvalStatus collectionStatus'
  );

  const totalPrice = cart.items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  res.json({ success: true, cart: { ...cart.toObject(), totalPrice } });
});

// @desc    Update cart item quantity
// @route   PUT /api/cart/:itemId
// @access  Private
const updateCartItem = asyncHandler(async (req, res) => {
  const { quantity } = req.body;
  if (!isValidQuantity(quantity)) {
    res.status(400);
    throw new Error('Quantity must be a positive whole number');
  }
  const cart = await Cart.findOne({ user: req.user._id });

  if (!cart) {
    res.status(404);
    throw new Error('Cart not found');
  }

  const item = cart.items.id(req.params.itemId);
  if (!item) {
    res.status(404);
    throw new Error('Item not found in cart');
  }

  const book = await Book.findById(item.book);
  if (!isBookPublished(book)) {
    res.status(409);
    throw new Error('This book is no longer available. Remove it from your cart to continue.');
  }
  if (quantity > book.stock) {
    res.status(400);
    throw new Error(`Only ${book.stock} copies available`);
  }

  item.quantity = quantity;
  item.price = getBookPrice(book);
  await cart.save();

  await cart.populate(
    'items.book',
    'title author coverImage price discountedPrice stock isActive approvalStatus collectionStatus'
  );

  const totalPrice = cart.items.reduce(
    (total, i) => total + i.price * i.quantity,
    0
  );

  res.json({ success: true, cart: { ...cart.toObject(), totalPrice } });
});

// @desc    Remove item from cart
// @route   DELETE /api/cart/:itemId
// @access  Private
const removeFromCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    res.status(404);
    throw new Error('Cart not found');
  }

  cart.items = cart.items.filter(
    (item) => item._id.toString() !== req.params.itemId
  );
  await cart.save();

  await cart.populate(
    'items.book',
    'title author coverImage price discountedPrice stock isActive approvalStatus collectionStatus'
  );

  const totalPrice = cart.items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  res.json({ success: true, cart: { ...cart.toObject(), totalPrice } });
});

// @desc    Clear cart
// @route   DELETE /api/cart
// @access  Private
const clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate({ user: req.user._id }, { items: [] });
  res.json({ success: true, message: 'Cart cleared' });
});

module.exports = { getCart, addToCart, updateCartItem, removeFromCart, clearCart };
