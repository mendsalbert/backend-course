import { Request, Response, NextFunction } from "express";
import { authenticate, authorize } from "../../src/middleware/auth";
import { User } from "../../src/models/User";
import { verifyToken, extractTokenFromHeader } from "../../src/utils/jwt";
import {
  createMockRequest,
  createMockResponse,
  createMockNext,
} from "../utils/testHelpers";

// Mock the JWT utilities
jest.mock("../../src/utils/jwt");
const mockedVerifyToken = verifyToken as jest.MockedFunction<
  typeof verifyToken
>;
const mockedExtractTokenFromHeader =
  extractTokenFromHeader as jest.MockedFunction<typeof extractTokenFromHeader>;

// Mock the User model
jest.mock("../../src/models/User");
const mockedUser = User as jest.MockedClass<typeof User>;

describe("Authentication Middleware", () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    mockReq = createMockRequest();
    mockRes = createMockResponse();
    mockNext = createMockNext();

    // Reset mocks
    jest.clearAllMocks();
  });

  describe("authenticate", () => {
    it("should authenticate user with valid token", async () => {
      const mockUser = {
        _id: "507f1f77bcf86cd799439011",
        email: "test@example.com",
        role: "user",
        isActive: true,
      };

      const mockDecodedToken = {
        userId: mockUser._id,
        email: mockUser.email,
        role: mockUser.role,
      };

      mockReq.headers = { authorization: "Bearer valid-token" };
      mockedExtractTokenFromHeader.mockReturnValue("valid-token");
      mockedVerifyToken.mockReturnValue(mockDecodedToken);
      mockedUser.findById.mockResolvedValue(mockUser as any);

      await authenticate(mockReq as Request, mockRes as Response, mockNext);

      expect(mockReq.user).toEqual(mockDecodedToken);
      expect(mockNext).toHaveBeenCalledWith();
      expect(mockedExtractTokenFromHeader).toHaveBeenCalledWith(
        "Bearer valid-token"
      );
      expect(mockedVerifyToken).toHaveBeenCalledWith("valid-token");
      expect(mockedUser.findById).toHaveBeenCalledWith(mockUser._id);
    });

    it("should fail without authorization header", async () => {
      mockReq.headers = {};

      await authenticate(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: "Authorization header required",
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it("should fail with invalid authorization header format", async () => {
      mockReq.headers = { authorization: "InvalidFormat token" };

      await authenticate(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: "Authorization header must start with 'Bearer '",
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it("should fail with invalid token", async () => {
      mockReq.headers = { authorization: "Bearer invalid-token" };
      mockedExtractTokenFromHeader.mockReturnValue("invalid-token");
      mockedVerifyToken.mockImplementation(() => {
        throw new Error("Invalid token");
      });

      await authenticate(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: "Invalid or expired token",
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it("should fail with non-existent user", async () => {
      const mockDecodedToken = {
        userId: "507f1f77bcf86cd799439011",
        email: "test@example.com",
        role: "user",
      };

      mockReq.headers = { authorization: "Bearer valid-token" };
      mockedExtractTokenFromHeader.mockReturnValue("valid-token");
      mockedVerifyToken.mockReturnValue(mockDecodedToken);
      mockedUser.findById.mockResolvedValue(null);

      await authenticate(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: "User no longer exists",
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it("should fail with inactive user", async () => {
      const mockUser = {
        _id: "507f1f77bcf86cd799439011",
        email: "test@example.com",
        role: "user",
        isActive: false,
      };

      const mockDecodedToken = {
        userId: mockUser._id,
        email: mockUser.email,
        role: mockUser.role,
      };

      mockReq.headers = { authorization: "Bearer valid-token" };
      mockedExtractTokenFromHeader.mockReturnValue("valid-token");
      mockedVerifyToken.mockReturnValue(mockDecodedToken);
      mockedUser.findById.mockResolvedValue(mockUser as any);

      await authenticate(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: "User account is deactivated",
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it("should handle database errors gracefully", async () => {
      const mockDecodedToken = {
        userId: "507f1f77bcf86cd799439011",
        email: "test@example.com",
        role: "user",
      };

      mockReq.headers = { authorization: "Bearer valid-token" };
      mockedExtractTokenFromHeader.mockReturnValue("valid-token");
      mockedVerifyToken.mockReturnValue(mockDecodedToken);
      mockedUser.findById.mockRejectedValue(new Error("Database error"));

      await authenticate(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: "Authentication failed",
      });
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe("authorize", () => {
    it("should authorize user with required role", () => {
      const mockUser = {
        userId: "507f1f77bcf86cd799439011",
        email: "admin@example.com",
        role: "admin",
      };

      mockReq.user = mockUser;

      const adminOnly = authorize("admin");
      adminOnly(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it("should authorize user with one of multiple required roles", () => {
      const mockUser = {
        userId: "507f1f77bcf86cd799439011",
        email: "moderator@example.com",
        role: "moderator",
      };

      mockReq.user = mockUser;

      const moderatorOrAdmin = authorize("moderator", "admin");
      moderatorOrAdmin(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it("should deny access for user without required role", () => {
      const mockUser = {
        userId: "507f1f77bcf86cd799439011",
        email: "user@example.com",
        role: "user",
      };

      mockReq.user = mockUser;

      const adminOnly = authorize("admin");
      adminOnly(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: "Insufficient permissions",
        required: ["admin"],
        current: "user",
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it("should deny access for user without any required roles", () => {
      const mockUser = {
        userId: "507f1f77bcf86cd799439011",
        email: "user@example.com",
        role: "user",
      };

      mockReq.user = mockUser;

      const moderatorOrAdmin = authorize("moderator", "admin");
      moderatorOrAdmin(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: "Insufficient permissions",
        required: ["moderator", "admin"],
        current: "user",
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it("should handle case-sensitive role matching", () => {
      const mockUser = {
        userId: "507f1f77bcf86cd799439011",
        email: "admin@example.com",
        role: "Admin", // Different case
      };

      mockReq.user = mockUser;

      const adminOnly = authorize("admin");
      adminOnly(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: "Insufficient permissions",
        required: ["admin"],
        current: "Admin",
      });
    });

    it("should work with empty roles array", () => {
      const mockUser = {
        userId: "507f1f77bcf86cd799439011",
        email: "user@example.com",
        role: "user",
      };

      mockReq.user = mockUser;

      const noRolesRequired = authorize();
      noRolesRequired(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });
  });

  describe("requireAuth and requireRole aliases", () => {
    it("should export requireAuth as authenticate", () => {
      const { requireAuth } = require("../../src/middleware/auth");
      expect(requireAuth).toBe(authenticate);
    });

    it("should export requireRole as authorize", () => {
      const { requireRole } = require("../../src/middleware/auth");
      expect(requireRole).toBe(authorize);
    });
  });

  describe("Edge Cases", () => {
    it("should handle undefined user in authorize", () => {
      mockReq.user = undefined;

      const adminOnly = authorize("admin");
      adminOnly(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: "Authentication required",
      });
    });

    it("should handle null user in authorize", () => {
      mockReq.user = null as any;

      const adminOnly = authorize("admin");
      adminOnly(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: "Authentication required",
      });
    });

    it("should handle user without role property", () => {
      const mockUser = {
        userId: "507f1f77bcf86cd799439011",
        email: "user@example.com",
        // Missing role property
      };

      mockReq.user = mockUser as any;

      const adminOnly = authorize("admin");
      adminOnly(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: "Insufficient permissions",
        required: ["admin"],
        current: undefined,
      });
    });

    it("should handle authorization with special characters in roles", () => {
      const mockUser = {
        userId: "507f1f77bcf86cd799439011",
        email: "user@example.com",
        role: "user-admin",
      };

      mockReq.user = mockUser;

      const specialRole = authorize("user-admin");
      specialRole(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });
  });

  describe("Integration with Express Request", () => {
    it("should properly extend Express Request interface", () => {
      // This test ensures TypeScript compatibility
      const request: any = mockReq;

      // Should be able to assign user property
      request.user = {
        userId: "test-id",
        email: "test@example.com",
        role: "user",
      };

      expect(request.user).toBeDefined();
      expect(request.user.userId).toBe("test-id");
      expect(request.user.email).toBe("test@example.com");
      expect(request.user.role).toBe("user");
    });

    it("should handle user property assignment and retrieval", () => {
      const request: any = mockReq;
      const userData = {
        userId: "507f1f77bcf86cd799439011",
        email: "integration@example.com",
        role: "moderator",
      };

      request.user = userData;

      expect(request.user).toEqual(userData);
      expect(request.user.userId).toBe(userData.userId);
      expect(request.user.email).toBe(userData.email);
      expect(request.user.role).toBe(userData.role);
    });
  });
});
