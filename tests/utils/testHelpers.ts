import { User } from "../../src/models/User";
import { File } from "../../src/models/File";
import { generateToken } from "../../src/utils/jwt";
import { JWTPayload } from "../../src/utils/jwt";
import mongoose from "mongoose";

export interface TestUser {
  _id: string;
  name: string;
  email: string;
  age: number;
  password: string;
  role: "user" | "admin" | "moderator";
  isActive: boolean;
  token: string;
}

export interface TestFile {
  _id: string;
  filename: string;
  originalName: string;
  mimetype: string;
  size: number;
  path: string;
  description?: string;
  tags: string[];
  uploadedBy: string;
  isPublic: boolean;
}

/**
 * Create a test user with specified role
 */
export const createTestUser = async (
  role: "user" | "admin" | "moderator" = "user",
  customData: Partial<TestUser> = {}
): Promise<TestUser> => {
  const defaultData = {
    name: "Test User",
    email: `test-${Date.now()}@example.com`,
    age: 25,
    password: "Password123",
    role,
    isActive: true,
  };

  const userData = { ...defaultData, ...customData };
  const user = new User(userData);
  await user.save();

  const token = generateToken({
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
  });

  return {
    _id: user._id.toString(),
    name: user.name,
    email: user.email,
    age: user.age,
    password: userData.password, // Return original password for testing
    role: user.role,
    isActive: user.isActive,
    token,
  };
};

/**
 * Create multiple test users
 */
export const createTestUsers = async (
  count: number,
  role: "user" | "admin" | "moderator" = "user"
): Promise<TestUser[]> => {
  const users: TestUser[] = [];

  for (let i = 0; i < count; i++) {
    const user = await createTestUser(role, {
      name: `Test User ${i + 1}`,
      email: `test-${i + 1}-${Date.now()}@example.com`,
    });
    users.push(user);
  }

  return users;
};

/**
 * Create a test file
 */
export const createTestFile = async (
  uploadedBy: string,
  customData: Partial<TestFile> = {}
): Promise<TestFile> => {
  const defaultData = {
    filename: `test-file-${Date.now()}.txt`,
    originalName: "test-file.txt",
    mimetype: "text/plain",
    size: 1024,
    path: `/tmp/test-file-${Date.now()}.txt`,
    description: "Test file for testing",
    tags: ["test", "document"],
    uploadedBy,
    isPublic: false,
  };

  const fileData = { ...defaultData, ...customData };
  const file = new File(fileData);
  await file.save();

  return {
    _id: file._id.toString(),
    filename: file.filename,
    originalName: file.originalName,
    mimetype: file.mimetype,
    size: file.size,
    path: file.path,
    description: file.description,
    tags: file.tags,
    uploadedBy: file.uploadedBy.toString(),
    isPublic: file.isPublic,
  };
};

/**
 * Create multiple test files
 */
export const createTestFiles = async (
  count: number,
  uploadedBy: string,
  isPublic: boolean = false
): Promise<TestFile[]> => {
  const files: TestFile[] = [];

  for (let i = 0; i < count; i++) {
    const file = await createTestFile(uploadedBy, {
      filename: `test-file-${i + 1}-${Date.now()}.txt`,
      originalName: `test-file-${i + 1}.txt`,
      description: `Test file ${i + 1} for testing`,
      tags: ["test", `file-${i + 1}`],
      isPublic,
    });
    files.push(file);
  }

  return files;
};

/**
 * Generate a JWT token for testing
 */
export const generateTestToken = (
  payload: Partial<JWTPayload> = {}
): string => {
  const defaultPayload: JWTPayload = {
    userId: new mongoose.Types.ObjectId().toString(),
    email: "test@example.com",
    role: "user",
  };

  const finalPayload = { ...defaultPayload, ...payload };
  return generateToken(finalPayload);
};

/**
 * Create a mock request object for testing
 */
export const createMockRequest = (data: any = {}) => {
  return {
    body: data.body || {},
    query: data.query || {},
    params: data.params || {},
    headers: data.headers || {},
    user: data.user || null,
    ...data,
  };
};

/**
 * Create a mock response object for testing
 */
export const createMockResponse = () => {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.send = jest.fn().mockReturnValue(res);
  res.setHeader = jest.fn().mockReturnValue(res);
  res.end = jest.fn().mockReturnValue(res);
  return res;
};

/**
 * Create a mock next function for testing middleware
 */
export const createMockNext = () => jest.fn();

/**
 * Wait for a specified amount of time (useful for async operations)
 */
export const wait = (ms: number): Promise<void> => {
  return new Promise((resolve) => setTimeout(resolve, ms));
};

/**
 * Generate random string for testing
 */
export const generateRandomString = (length: number = 10): string => {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

/**
 * Generate random email for testing
 */
export const generateRandomEmail = (): string => {
  return `test-${generateRandomString(8)}@example.com`;
};

/**
 * Clean up test data
 */
export const cleanupTestData = async (): Promise<void> => {
  try {
    await User.deleteMany({});
    await File.deleteMany({});
  } catch (error) {
    console.error("Error cleaning up test data:", error);
  }
};
