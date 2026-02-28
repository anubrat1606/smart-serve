/**
 * Jest Test Setup
 * Configures test environment for property-based testing
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Set test timeout
jest.setTimeout(30000);

// Connect to test database before all tests
beforeAll(async () => {
  const MONGO_URI = process.env.MONGO_TEST_URI || 'mongodb://localhost:27017/smartserve-test';
  
  await mongoose.connect(MONGO_URI);
  console.log('✅ Connected to test database');
});

// Clean up after each test
afterEach(async () => {
  // Clear all collections after each test
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

// Disconnect after all tests
afterAll(async () => {
  await mongoose.connection.close();
  console.log('✅ Disconnected from test database');
});
