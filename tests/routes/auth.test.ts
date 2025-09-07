import request from "supertest";
import app from "../../src/index";
import { User } from "../../src/models/User";
import {
  createTestUser,
  createTestUsers,
  TestUser,
} from "../utils/testHelpers";

describe("Authentication Routes", () => {
  let testUser: TestUser;
  let adminUser: TestUser;

  beforeEach(async () => {
    // Create test users for each test
    testUser = await createTestUser("user");
    adminUser = await createTestUser("admin");
  });

  describe("POST /api/v1/auth/register", () => {
    it("should register a new user successfully", async () => {
      const newUserData = {
        name: "John Doe",
        email: "john.doe@example.com",
        age: 30,
        password: "SecurePass123",
        role: "user",
      };

      const response = await request(app)
        .post("/api/v1/auth/register")
        .send(newUserData)
        .expect(201);

      expect(response.body).toHaveProperty(
        "message",
        "User registered successfully"
      );
      expect(response.body).toHaveProperty("user");
      expect(response.body).toHaveProperty("token");
      expect(response.body.user.email).toBe(newUserData.email);
      expect(response.body.user.name).toBe(newUserData.name);
      expect(response.body.user.role).toBe(newUserData.role);
      expect(response.body.user).not.toHaveProperty("password");
    });

    it("should fail with invalid email format", async () => {
      const invalidUserData = {
        name: "John Doe",
        email: "invalid-email",
        age: 30,
        password: "SecurePass123",
      };

      const response = await request(app)
        .post("/api/v1/auth/register")
        .send(invalidUserData)
        .expect(400);

      expect(response.body).toHaveProperty("message", "Validation failed");
      expect(response.body.errors).toHaveLength(1);
      expect(response.body.errors[0].field).toBe("email");
    });

    it("should fail with weak password", async () => {
      const weakPasswordData = {
        name: "John Doe",
        email: "john.doe@example.com",
        age: 30,
        password: "weak",
      };

      const response = await request(app)
        .post("/api/v1/auth/register")
        .send(weakPasswordData)
        .expect(400);

      expect(response.body).toHaveProperty("message", "Validation failed");
      expect(response.body.errors).toHaveLength(1);
      expect(response.body.errors[0].field).toBe("password");
    });

    it("should fail with duplicate email", async () => {
      const duplicateUserData = {
        name: "Another User",
        email: testUser.email,
        age: 25,
        password: "SecurePass123",
      };

      const response = await request(app)
        .post("/api/v1/auth/register")
        .send(duplicateUserData)
        .expect(400);

      expect(response.body).toHaveProperty("message", "User already exists");
    });

    it("should fail with invalid age", async () => {
      const invalidAgeData = {
        name: "John Doe",
        email: "john.doe@example.com",
        age: 150,
        password: "SecurePass123",
      };

      const response = await request(app)
        .post("/api/v1/auth/register")
        .send(invalidAgeData)
        .expect(400);

      expect(response.body).toHaveProperty("message", "Validation failed");
      expect(response.body.errors).toHaveLength(1);
      expect(response.body.errors[0].field).toBe("age");
    });
  });

  describe("POST /api/v1/auth/login", () => {
    it("should login user successfully with valid credentials", async () => {
      const loginData = {
        email: testUser.email,
        password: testUser.password,
      };

      const response = await request(app)
        .post("/api/v1/auth/login")
        .send(loginData)
        .expect(200);

      expect(response.body).toHaveProperty("message", "Login successful");
      expect(response.body).toHaveProperty("user");
      expect(response.body).toHaveProperty("token");
      expect(response.body.user.email).toBe(testUser.email);
      expect(response.body.user).not.toHaveProperty("password");
    });

    it("should fail with invalid email", async () => {
      const invalidLoginData = {
        email: "nonexistent@example.com",
        password: "Password123",
      };

      const response = await request(app)
        .post("/api/v1/auth/login")
        .send(invalidLoginData)
        .expect(401);

      expect(response.body).toHaveProperty("message", "Invalid credentials");
    });

    it("should fail with invalid password", async () => {
      const invalidLoginData = {
        email: testUser.email,
        password: "WrongPassword123",
      };

      const response = await request(app)
        .post("/api/v1/auth/login")
        .send(invalidLoginData)
        .expect(401);

      expect(response.body).toHaveProperty("message", "Invalid credentials");
    });

    it("should fail with inactive user", async () => {
      // Deactivate the test user
      await User.findByIdAndUpdate(testUser._id, { isActive: false });

      const loginData = {
        email: testUser.email,
        password: testUser.password,
      };

      const response = await request(app)
        .post("/api/v1/auth/login")
        .send(loginData)
        .expect(401);

      expect(response.body).toHaveProperty("message", "Invalid credentials");
    });

    it("should fail with missing email", async () => {
      const invalidLoginData = {
        password: "Password123",
      };

      const response = await request(app)
        .post("/api/v1/auth/login")
        .send(invalidLoginData)
        .expect(400);

      expect(response.body).toHaveProperty("message", "Validation failed");
    });

    it("should fail with missing password", async () => {
      const invalidLoginData = {
        email: testUser.email,
      };

      const response = await request(app)
        .post("/api/v1/auth/login")
        .send(invalidLoginData)
        .expect(400);

      expect(response.body).toHaveProperty("message", "Validation failed");
    });
  });

  describe("GET /api/v1/auth/profile", () => {
    it("should get user profile with valid token", async () => {
      const response = await request(app)
        .get("/api/v1/auth/profile")
        .set("Authorization", `Bearer ${testUser.token}`)
        .expect(200);

      expect(response.body).toHaveProperty("user");
      expect(response.body.user.email).toBe(testUser.email);
      expect(response.body.user.name).toBe(testUser.name);
      expect(response.body.user).not.toHaveProperty("password");
    });

    it("should fail without authorization header", async () => {
      const response = await request(app)
        .get("/api/v1/auth/profile")
        .expect(401);

      expect(response.body).toHaveProperty(
        "message",
        "Authorization header required"
      );
    });

    it("should fail with invalid token", async () => {
      const response = await request(app)
        .get("/api/v1/auth/profile")
        .set("Authorization", "Bearer invalid-token")
        .expect(401);

      expect(response.body).toHaveProperty(
        "message",
        "Invalid or expired token"
      );
    });

    it("should fail with expired token", async () => {
      // Create a token with short expiration
      const expiredToken = await createTestUser("user", {
        email: "expired@example.com",
      });

      const response = await request(app)
        .get("/api/v1/auth/profile")
        .set("Authorization", `Bearer ${expiredToken.token}`)
        .expect(401);

      expect(response.body).toHaveProperty(
        "message",
        "Invalid or expired token"
      );
    });
  });

  describe("PUT /api/v1/auth/profile", () => {
    it("should update user profile successfully", async () => {
      const updateData = {
        name: "Updated Name",
        age: 26,
      };

      const response = await request(app)
        .put("/api/v1/auth/profile")
        .set("Authorization", `Bearer ${testUser.token}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty(
        "message",
        "Profile updated successfully"
      );
      expect(response.body.user.name).toBe(updateData.name);
      expect(response.body.user.age).toBe(updateData.age);
    });

    it("should fail with invalid name format", async () => {
      const invalidUpdateData = {
        name: "A", // Too short
        age: 26,
      };

      const response = await request(app)
        .put("/api/v1/auth/profile")
        .set("Authorization", `Bearer ${testUser.token}`)
        .send(invalidUpdateData)
        .expect(400);

      expect(response.body).toHaveProperty("message", "Validation failed");
    });

    it("should fail with invalid age", async () => {
      const invalidUpdateData = {
        name: "Valid Name",
        age: 150, // Too high
      };

      const response = await request(app)
        .put("/api/v1/auth/profile")
        .set("Authorization", `Bearer ${testUser.token}`)
        .send(invalidUpdateData)
        .expect(400);

      expect(response.body).toHaveProperty("message", "Validation failed");
    });

    it("should fail without authentication", async () => {
      const updateData = {
        name: "Updated Name",
        age: 26,
      };

      const response = await request(app)
        .put("/api/v1/auth/profile")
        .send(updateData)
        .expect(401);

      expect(response.body).toHaveProperty(
        "message",
        "Authorization header required"
      );
    });
  });

  describe("GET /api/v1/auth/users (Admin Only)", () => {
    it("should get all users with pagination for admin", async () => {
      // Create additional test users
      await createTestUsers(5, "user");

      const response = await request(app)
        .get("/api/v1/auth/users?page=1&limit=3")
        .set("Authorization", `Bearer ${adminUser.token}`)
        .expect(200);

      expect(response.body).toHaveProperty("data");
      expect(response.body).toHaveProperty("pagination");
      expect(response.body.data).toHaveLength(3);
      expect(response.body.pagination.currentPage).toBe(1);
      expect(response.body.pagination.itemsPerPage).toBe(3);
    });

    it("should filter users by role", async () => {
      // Create users with different roles
      await createTestUser("moderator");
      await createTestUser("admin");

      const response = await request(app)
        .get("/api/v1/auth/users?role=user")
        .set("Authorization", `Bearer ${adminUser.token}`)
        .expect(200);

      expect(
        response.body.data.every((user: any) => user.role === "user")
      ).toBe(true);
    });

    it("should sort users by creation date", async () => {
      await createTestUsers(3, "user");

      const response = await request(app)
        .get("/api/v1/auth/users?sortBy=createdAt&sortOrder=asc")
        .set("Authorization", `Bearer ${adminUser.token}`)
        .expect(200);

      expect(response.body.data).toHaveLength(4); // 3 new + 1 existing
    });

    it("should fail for non-admin users", async () => {
      const response = await request(app)
        .get("/api/v1/auth/users")
        .set("Authorization", `Bearer ${testUser.token}`)
        .expect(403);

      expect(response.body).toHaveProperty(
        "message",
        "Insufficient permissions"
      );
    });

    it("should fail without authentication", async () => {
      const response = await request(app).get("/api/v1/auth/users").expect(401);

      expect(response.body).toHaveProperty(
        "message",
        "Authorization header required"
      );
    });
  });

  describe("PATCH /api/v1/auth/users/:userId/role (Admin Only)", () => {
    it("should update user role successfully for admin", async () => {
      const updateData = {
        role: "moderator",
      };

      const response = await request(app)
        .patch(`/api/v1/auth/users/${testUser._id}/role`)
        .set("Authorization", `Bearer ${adminUser.token}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty(
        "message",
        "User role updated successfully"
      );
      expect(response.body.user.role).toBe("moderator");
    });

    it("should fail with invalid role", async () => {
      const invalidUpdateData = {
        role: "invalid-role",
      };

      const response = await request(app)
        .patch(`/api/v1/auth/users/${testUser._id}/role`)
        .set("Authorization", `Bearer ${adminUser.token}`)
        .send(invalidUpdateData)
        .expect(400);

      expect(response.body).toHaveProperty("message", "Validation failed");
    });

    it("should fail with invalid user ID", async () => {
      const updateData = {
        role: "moderator",
      };

      const response = await request(app)
        .patch("/api/v1/auth/users/invalid-id/role")
        .set("Authorization", `Bearer ${adminUser.token}`)
        .send(updateData)
        .expect(400);

      expect(response.body).toHaveProperty("message", "Validation failed");
    });

    it("should fail for non-admin users", async () => {
      const updateData = {
        role: "moderator",
      };

      const response = await request(app)
        .patch(`/api/v1/auth/users/${testUser._id}/role`)
        .set("Authorization", `Bearer ${testUser.token}`)
        .send(updateData)
        .expect(403);

      expect(response.body).toHaveProperty(
        "message",
        "Insufficient permissions"
      );
    });

    it("should fail with non-existent user", async () => {
      const nonExistentId = "507f1f77bcf86cd799439011";
      const updateData = {
        role: "moderator",
      };

      const response = await request(app)
        .patch(`/api/v1/auth/users/${nonExistentId}/role`)
        .set("Authorization", `Bearer ${adminUser.token}`)
        .send(updateData)
        .expect(404);

      expect(response.body).toHaveProperty("message", "User not found");
    });
  });

  describe("Rate Limiting", () => {
    it("should enforce rate limiting on registration", async () => {
      const userData = {
        name: "Rate Test User",
        email: "rate.test@example.com",
        age: 25,
        password: "SecurePass123",
      };

      // Make multiple requests to trigger rate limiting
      for (let i = 0; i < 6; i++) {
        const response = await request(app)
          .post("/api/v1/auth/register")
          .send({ ...userData, email: `rate.test.${i}@example.com` });

        if (i < 5) {
          expect(response.status).toBe(201);
        } else {
          expect(response.status).toBe(429); // Rate limited
          expect(response.body).toHaveProperty("message");
          expect(response.body.message).toContain(
            "Too many authentication attempts"
          );
        }
      }
    });

    it("should enforce rate limiting on login", async () => {
      const loginData = {
        email: "nonexistent@example.com",
        password: "WrongPassword123",
      };

      // Make multiple failed login attempts to trigger rate limiting
      for (let i = 0; i < 6; i++) {
        const response = await request(app)
          .post("/api/v1/auth/login")
          .send(loginData);

        if (i < 5) {
          expect(response.status).toBe(401);
        } else {
          expect(response.status).toBe(429); // Rate limited
          expect(response.body).toHaveProperty("message");
          expect(response.body.message).toContain(
            "Too many authentication attempts"
          );
        }
      }
    });
  });
});
