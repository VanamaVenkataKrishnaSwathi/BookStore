const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const User = require('../models/User');

dotenv.config({ path: path.join(__dirname, '../.env') });

const createAdmin = async () => {
  const { ADMIN_BOOTSTRAP_EMAIL, ADMIN_BOOTSTRAP_PASSWORD, ADMIN_BOOTSTRAP_NAME } = process.env;

  if (!ADMIN_BOOTSTRAP_EMAIL || !ADMIN_BOOTSTRAP_PASSWORD || !ADMIN_BOOTSTRAP_NAME) {
    throw new Error(
      'Set ADMIN_BOOTSTRAP_NAME, ADMIN_BOOTSTRAP_EMAIL, and ADMIN_BOOTSTRAP_PASSWORD before running this command.'
    );
  }
  if (ADMIN_BOOTSTRAP_PASSWORD.length < 12) {
    throw new Error('The bootstrap password must be at least 12 characters long.');
  }

  await mongoose.connect(process.env.MONGODB_URI);

  const existingAdmin = await User.exists({ role: 'admin' });
  if (existingAdmin) {
    throw new Error('An admin account already exists. No database changes were made.');
  }

  const email = ADMIN_BOOTSTRAP_EMAIL.trim().toLowerCase();
  const existingUser = await User.exists({ email });
  if (existingUser) {
    throw new Error(
      'An account already uses this email. No role or password was changed; choose another email or have an admin promote that account.'
    );
  }

  const admin = await User.create({
    name: ADMIN_BOOTSTRAP_NAME.trim(),
    email,
    password: ADMIN_BOOTSTRAP_PASSWORD,
    role: 'admin',
  });

  console.log(`Admin account created for ${admin.email}. The password was not displayed.`);
};

createAdmin()
  .catch((error) => {
    console.error(`Admin bootstrap failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
