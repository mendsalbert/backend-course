import dotenv from "dotenv";
import mongoose from "mongoose";

// Load test environment variables
dotenv.config({ path: ".env.test" });

// Set test environment
process.env["NODE_ENV"] = "test";
process.env["MONGODB_URI"] =
  process.env["MONGODB_URI_TEST"] ||
  "mongodb://localhost:27017/backend_course_test";
process.env["JWT_SECRET"] = "test-jwt-secret-key";
process.env["JWT_EXPIRES_IN"] = "1h";

// Global test timeout
jest.setTimeout(30000);

// Global beforeAll - Connect to test database
beforeAll(async () => {
  try {
    await mongoose.connect(process.env["MONGODB_URI"] as string);
    console.log("✅ Connected to test database");
  } catch (error) {
    console.error("❌ Failed to connect to test database:", error);
    process.exit(1);
  }
});

// Global afterAll - Disconnect from test database
afterAll(async () => {
  try {
    await mongoose.connection.close();
    console.log("✅ Disconnected from test database");
  } catch (error) {
    console.error("❌ Error disconnecting from test database:", error);
  }
});

// Global beforeEach - Clear all collections
beforeEach(async () => {
  const collections = mongoose.connection.collections;

  for (const key in collections) {
    const collection = collections[key];
    if (collection) {
      await collection.deleteMany({});
    }
  }
});

// Global afterEach - Clean up
afterEach(async () => {
  // Clean up any remaining data
  jest.clearAllMocks();
});

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};
