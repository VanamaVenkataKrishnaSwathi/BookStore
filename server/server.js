const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');
const Category = require('./models/Category');
const Order = require('./models/Order');
const User = require('./models/User');
const DeliveryAssignment = require('./models/DeliveryAssignment');
const defaultCategories = require('./seed/defaultCategories');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

// Load env
dotenv.config();

const app = express();

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), {
  setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
}));

// CORS
app.use(
  cors({
    origin: [
      'http://localhost:5173',
      'http://localhost:3000',
      'http://127.0.0.1:5173',
      'http://127.0.0.1:3000',
    ],
    credentials: true,
  })
);

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/books', require('./routes/bookRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/reviews', require('./routes/reviewRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/seller', require('./routes/sellerRoutes'));
app.use('/api/delivery', require('./routes/deliveryRoutes'));

// Health check
app.get('/api/health', (req, res) =>
  res.json({ status: 'OK', timestamp: new Date().toISOString() })
);

// Error handlers
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const ensureDefaultCategories = async () => {
  for (const category of defaultCategories) {
    await Category.updateOne(
      { slug: category.slug },
      { $setOnInsert: category },
      { upsert: true }
    );
  }
};

const migrateDeliveryStatuses = async () => {
  const legacyStatuses = {
    pending: 'order_placed',
    processing: 'order_confirmed',
    shipped: 'delivery_boy_assigned',
    delivered: 'delivered',
    cancelled: 'cancelled',
  };
  await Promise.all(Object.entries(legacyStatuses).map(([orderStatus, deliveryStatus]) =>
    Order.updateMany(
      { deliveryStatus: { $exists: false }, orderStatus },
      { $set: { deliveryStatus, deliveryBoy: null, deliveryHistory: [] } }
    )
  ));
};

const initializeDeliveryAssignments = async () => {
  await DeliveryAssignment.init();
  const activeAssignments = await DeliveryAssignment.find({ status: 'active' }).select('person').lean();
  await Promise.all(activeAssignments.map(({ person, _id }) =>
    User.updateOne({ _id: person }, { $set: { activeDeliveryAssignment: _id } })
  ));
};

const startServer = async () => {
  await connectDB();
  await initializeDeliveryAssignments();
  await ensureDefaultCategories();
  await migrateDeliveryStatuses();
  app.listen(PORT, () => {
    console.log(`🚀 Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
  });
};

startServer().catch((error) => {
  console.error(`❌ Failed to start server: ${error.message}`);
  process.exit(1);
});
