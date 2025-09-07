import mongoose from "mongoose";

const TEST_MONGODB_URI =
  process.env.MONGODB_URI_TEST ||
  "mongodb://localhost:27017/backend_course_test";

export const connectTestDB = async (): Promise<void> => {
  try {
    if (mongoose.connection.readyState === 1) {
      return; // Already connected
    }

    await mongoose.connect(TEST_MONGODB_URI);
    console.log("✅ Connected to test database");
  } catch (error) {
    console.error("❌ Failed to connect to test database:", error);
    throw error;
  }
};

export const disconnectTestDB = async (): Promise<void> => {
  try {
    if (mongoose.connection.readyState === 0) {
      return; // Already disconnected
    }

    await mongoose.connection.close();
    console.log("✅ Disconnected from test database");
  } catch (error) {
    console.error("❌ Error disconnecting from test database:", error);
    throw error;
  }
};

export const clearTestDB = async (): Promise<void> => {
  try {
    const collections = mongoose.connection.collections;

    for (const key in collections) {
      const collection = collections[key];
      await collection.deleteMany({});
    }

    console.log("✅ Test database cleared");
  } catch (error) {
    console.error("❌ Error clearing test database:", error);
    throw error;
  }
};

export const dropTestDB = async (): Promise<void> => {
  try {
    await mongoose.connection.dropDatabase();
    console.log("✅ Test database dropped");
  } catch (error) {
    console.error("❌ Error dropping test database:", error);
    throw error;
  }
};

export const getTestDBConnection = () => mongoose.connection;

export const isTestDBConnected = (): boolean => {
  return mongoose.connection.readyState === 1;
};
