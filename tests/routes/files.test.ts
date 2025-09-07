import request from "supertest";
import app from "../../src/index";
import { File } from "../../src/models/File";
import {
  createTestUser,
  createTestFile,
  createTestFiles,
  TestUser,
  TestFile,
} from "../utils/testHelpers";
import path from "path";
import fs from "fs";

describe("File Management Routes", () => {
  let testUser: TestUser;
  let adminUser: TestUser;
  let testFile: TestFile;

  beforeEach(async () => {
    // Create test users and file for each test
    testUser = await createTestUser("user");
    adminUser = await createTestUser("admin");
    testFile = await createTestFile(testUser._id);
  });

  describe("POST /api/v1/files/upload", () => {
    it("should upload a single file successfully", async () => {
      const filePath = path.join(__dirname, "../fixtures/test-file.txt");

      // Create a test file if it doesn't exist
      if (!fs.existsSync(filePath)) {
        fs.writeFileSync(
          filePath,
          "This is a test file for testing file uploads"
        );
      }

      const response = await request(app)
        .post("/api/v1/files/upload")
        .set("Authorization", `Bearer ${testUser.token}`)
        .attach("file", filePath)
        .field("description", "Test file upload")
        .field("tags", JSON.stringify(["test", "document"]))
        .field("isPublic", "false")
        .expect(201);

      expect(response.body).toHaveProperty(
        "message",
        "File uploaded successfully"
      );
      expect(response.body).toHaveProperty("file");
      expect(response.body.file.originalName).toBe("test-file.txt");
      expect(response.body.file.description).toBe("Test file upload");
      expect(response.body.file.tags).toEqual(["test", "document"]);
      expect(response.body.file.isPublic).toBe(false);
      expect(response.body.file.uploadedBy).toBe(testUser._id);
    });

    it("should fail without authentication", async () => {
      const filePath = path.join(__dirname, "../fixtures/test-file.txt");

      const response = await request(app)
        .post("/api/v1/files/upload")
        .attach("file", filePath)
        .expect(401);

      expect(response.body).toHaveProperty(
        "message",
        "Authorization header required"
      );
    });

    it("should fail without file", async () => {
      const response = await request(app)
        .post("/api/v1/files/upload")
        .set("Authorization", `Bearer ${testUser.token}`)
        .field("description", "Test file upload")
        .expect(400);

      expect(response.body).toHaveProperty("message", "No file uploaded");
    });

    it("should fail with invalid file type", async () => {
      const filePath = path.join(__dirname, "../fixtures/test-file.exe");

      // Create an invalid file type
      if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, "This is an executable file");
      }

      const response = await request(app)
        .post("/api/v1/files/upload")
        .set("Authorization", `Bearer ${testUser.token}`)
        .attach("file", filePath)
        .expect(400);

      expect(response.body).toHaveProperty("message");
      expect(response.body.message).toContain("File type");
    });

    it("should fail with file too large", async () => {
      const filePath = path.join(__dirname, "../fixtures/large-file.txt");

      // Create a large file (6MB)
      const largeContent = "x".repeat(6 * 1024 * 1024);
      fs.writeFileSync(filePath, largeContent);

      const response = await request(app)
        .post("/api/v1/files/upload")
        .set("Authorization", `Bearer ${testUser.token}`)
        .attach("file", filePath)
        .expect(400);

      expect(response.body).toHaveProperty("message");
      expect(response.body.message).toContain("File too large");

      // Clean up
      fs.unlinkSync(filePath);
    });
  });

  describe("POST /api/v1/files/upload-multiple", () => {
    it("should upload multiple files successfully", async () => {
      const file1Path = path.join(__dirname, "../fixtures/test-file-1.txt");
      const file2Path = path.join(__dirname, "../fixtures/test-file-2.txt");

      // Create test files
      fs.writeFileSync(file1Path, "Test file 1 content");
      fs.writeFileSync(file2Path, "Test file 2 content");

      const response = await request(app)
        .post("/api/v1/files/upload-multiple")
        .set("Authorization", `Bearer ${testUser.token}`)
        .attach("files", file1Path)
        .attach("files", file2Path)
        .field("description", "Multiple file upload test")
        .field("tags", JSON.stringify(["batch", "test"]))
        .field("isPublic", "true")
        .expect(201);

      expect(response.body).toHaveProperty(
        "message",
        "2 files uploaded successfully"
      );
      expect(response.body).toHaveProperty("files");
      expect(response.body.files).toHaveLength(2);
      expect(response.body.files[0].description).toBe(
        "Multiple file upload test"
      );
      expect(response.body.files[0].isPublic).toBe(true);

      // Clean up
      fs.unlinkSync(file1Path);
      fs.unlinkSync(file2Path);
    });

    it("should fail with too many files", async () => {
      const files = [];
      const filePaths = [];

      // Create 6 test files (exceeds limit of 5)
      for (let i = 0; i < 6; i++) {
        const filePath = path.join(__dirname, `../fixtures/test-file-${i}.txt`);
        fs.writeFileSync(filePath, `Test file ${i} content`);
        files.push(filePath);
        filePaths.push(filePath);
      }

      const response = await request(app)
        .post("/api/v1/files/upload-multiple")
        .set("Authorization", `Bearer ${testUser.token}`)
        .attach("files", files[0])
        .attach("files", files[1])
        .attach("files", files[2])
        .attach("files", files[3])
        .attach("files", files[4])
        .attach("files", files[5])
        .expect(400);

      expect(response.body).toHaveProperty("message");
      expect(response.body.message).toContain("Too many files");

      // Clean up
      filePaths.forEach((filePath) => {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      });
    });
  });

  describe("GET /api/v1/files", () => {
    beforeEach(async () => {
      // Create additional test files
      await createTestFiles(5, testUser._id, false);
      await createTestFiles(3, testUser._id, true); // Public files
    });

    it("should get files with pagination", async () => {
      const response = await request(app)
        .get("/api/v1/files?page=1&limit=3")
        .set("Authorization", `Bearer ${testUser.token}`)
        .expect(200);

      expect(response.body).toHaveProperty("data");
      expect(response.body).toHaveProperty("pagination");
      expect(response.body.data).toHaveLength(3);
      expect(response.body.pagination.currentPage).toBe(1);
      expect(response.body.pagination.itemsPerPage).toBe(3);
      expect(response.body.pagination.totalItems).toBeGreaterThan(0);
    });

    it("should filter files by public status", async () => {
      const response = await request(app)
        .get("/api/v1/files?isPublic=true")
        .set("Authorization", `Bearer ${testUser.token}`)
        .expect(200);

      expect(
        response.body.data.every((file: any) => file.isPublic === true)
      ).toBe(true);
    });

    it("should filter files by tags", async () => {
      const response = await request(app)
        .get("/api/v1/files?tags=test")
        .set("Authorization", `Bearer ${testUser.token}`)
        .expect(200);

      expect(
        response.body.data.every((file: any) => file.tags.includes("test"))
      ).toBe(true);
    });

    it("should sort files by creation date", async () => {
      const response = await request(app)
        .get("/api/v1/files?sortBy=createdAt&sortOrder=desc")
        .set("Authorization", `Bearer ${testUser.token}`)
        .expect(200);

      const dates = response.body.data.map(
        (file: any) => new Date(file.createdAt)
      );
      for (let i = 1; i < dates.length; i++) {
        expect(dates[i - 1] >= dates[i]).toBe(true);
      }
    });

    it("should only show user's own files and public files", async () => {
      const response = await request(app)
        .get("/api/v1/files")
        .set("Authorization", `Bearer ${testUser.token}`)
        .expect(200);

      response.body.data.forEach((file: any) => {
        const isOwnFile = file.uploadedBy === testUser._id;
        const isPublic = file.isPublic === true;
        expect(isOwnFile || isPublic).toBe(true);
      });
    });

    it("should fail without authentication", async () => {
      const response = await request(app).get("/api/v1/files").expect(401);

      expect(response.body).toHaveProperty(
        "message",
        "Authorization header required"
      );
    });
  });

  describe("GET /api/v1/files/:fileId", () => {
    it("should get file by ID successfully", async () => {
      const response = await request(app)
        .get(`/api/v1/files/${testFile._id}`)
        .set("Authorization", `Bearer ${testUser.token}`)
        .expect(200);

      expect(response.body).toHaveProperty("file");
      expect(response.body.file._id).toBe(testFile._id);
      expect(response.body.file.originalName).toBe(testFile.originalName);
    });

    it("should allow access to public files for any authenticated user", async () => {
      const publicFile = await createTestFile(testUser._id, { isPublic: true });
      const otherUser = await createTestUser("user");

      const response = await request(app)
        .get(`/api/v1/files/${publicFile._id}`)
        .set("Authorization", `Bearer ${otherUser.token}`)
        .expect(200);

      expect(response.body.file._id).toBe(publicFile._id);
    });

    it("should deny access to private files for non-owners", async () => {
      const otherUser = await createTestUser("user");

      const response = await request(app)
        .get(`/api/v1/files/${testFile._id}`)
        .set("Authorization", `Bearer ${otherUser.token}`)
        .expect(403);

      expect(response.body).toHaveProperty("message", "Access denied");
    });

    it("should fail with invalid file ID", async () => {
      const response = await request(app)
        .get("/api/v1/files/invalid-id")
        .set("Authorization", `Bearer ${testUser.token}`)
        .expect(400);

      expect(response.body).toHaveProperty("message", "Validation failed");
    });

    it("should fail with non-existent file", async () => {
      const nonExistentId = "507f1f77bcf86cd799439011";

      const response = await request(app)
        .get(`/api/v1/files/${nonExistentId}`)
        .set("Authorization", `Bearer ${testUser.token}`)
        .expect(404);

      expect(response.body).toHaveProperty("message", "File not found");
    });
  });

  describe("GET /api/v1/files/:fileId/download", () => {
    it("should download file successfully", async () => {
      const response = await request(app)
        .get(`/api/v1/files/${testFile._id}/download`)
        .set("Authorization", `Bearer ${testUser.token}`)
        .expect(200);

      expect(response.headers["content-type"]).toBe(testFile.mimetype);
      expect(response.headers["content-disposition"]).toContain(
        testFile.originalName
      );
    });

    it("should increment download count", async () => {
      const initialCount = testFile.downloadCount;

      await request(app)
        .get(`/api/v1/files/${testFile._id}/download`)
        .set("Authorization", `Bearer ${testUser.token}`)
        .expect(200);

      const updatedFile = await File.findById(testFile._id);
      expect(updatedFile?.downloadCount).toBe(initialCount + 1);
    });

    it("should deny download access to private files for non-owners", async () => {
      const otherUser = await createTestUser("user");

      const response = await request(app)
        .get(`/api/v1/files/${testFile._id}/download`)
        .set("Authorization", `Bearer ${otherUser.token}`)
        .expect(403);

      expect(response.body).toHaveProperty("message", "Access denied");
    });

    it("should fail with file not found on disk", async () => {
      // Delete the file from disk
      if (fs.existsSync(testFile.path)) {
        fs.unlinkSync(testFile.path);
      }

      const response = await request(app)
        .get(`/api/v1/files/${testFile._id}/download`)
        .set("Authorization", `Bearer ${testUser.token}`)
        .expect(404);

      expect(response.body).toHaveProperty("message", "File not found on disk");
    });
  });

  describe("PUT /api/v1/files/:fileId", () => {
    it("should update file metadata successfully", async () => {
      const updateData = {
        description: "Updated file description",
        tags: JSON.stringify(["updated", "test"]),
        isPublic: "true",
      };

      const response = await request(app)
        .put(`/api/v1/files/${testFile._id}`)
        .set("Authorization", `Bearer ${testUser.token}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty(
        "message",
        "File updated successfully"
      );
      expect(response.body.file.description).toBe("Updated file description");
      expect(response.body.file.tags).toEqual(["updated", "test"]);
      expect(response.body.file.isPublic).toBe(true);
    });

    it("should fail for non-owners", async () => {
      const otherUser = await createTestUser("user");
      const updateData = {
        description: "Updated description",
      };

      const response = await request(app)
        .put(`/api/v1/files/${testFile._id}`)
        .set("Authorization", `Bearer ${otherUser.token}`)
        .send(updateData)
        .expect(403);

      expect(response.body).toHaveProperty("message", "Access denied");
    });

    it("should allow admin to update any file", async () => {
      const updateData = {
        description: "Admin updated description",
      };

      const response = await request(app)
        .put(`/api/v1/files/${testFile._id}`)
        .set("Authorization", `Bearer ${adminUser.token}`)
        .send(updateData)
        .expect(200);

      expect(response.body.file.description).toBe("Admin updated description");
    });

    it("should fail with invalid file ID", async () => {
      const updateData = {
        description: "Updated description",
      };

      const response = await request(app)
        .put("/api/v1/files/invalid-id")
        .set("Authorization", `Bearer ${testUser.token}`)
        .send(updateData)
        .expect(400);

      expect(response.body).toHaveProperty("message", "Validation failed");
    });
  });

  describe("DELETE /api/v1/files/:fileId", () => {
    it("should delete file successfully", async () => {
      const response = await request(app)
        .delete(`/api/v1/files/${testFile._id}`)
        .set("Authorization", `Bearer ${testUser.token}`)
        .expect(200);

      expect(response.body).toHaveProperty(
        "message",
        "File deleted successfully"
      );

      // Verify file is deleted from database
      const deletedFile = await File.findById(testFile._id);
      expect(deletedFile).toBeNull();
    });

    it("should fail for non-owners", async () => {
      const otherUser = await createTestUser("user");

      const response = await request(app)
        .delete(`/api/v1/files/${testFile._id}`)
        .set("Authorization", `Bearer ${otherUser.token}`)
        .expect(403);

      expect(response.body).toHaveProperty("message", "Access denied");
    });

    it("should allow admin to delete any file", async () => {
      const response = await request(app)
        .delete(`/api/v1/files/${testFile._id}`)
        .set("Authorization", `Bearer ${adminUser.token}`)
        .expect(200);

      expect(response.body).toHaveProperty(
        "message",
        "File deleted successfully"
      );
    });

    it("should fail with invalid file ID", async () => {
      const response = await request(app)
        .delete("/api/v1/files/invalid-id")
        .set("Authorization", `Bearer ${testUser.token}`)
        .expect(400);

      expect(response.body).toHaveProperty("message", "Validation failed");
    });
  });

  describe("GET /api/v1/files/search", () => {
    beforeEach(async () => {
      // Create files with different content for search testing
      await createTestFile(testUser._id, {
        originalName: "report-2024.pdf",
        description: "Annual financial report for 2024",
        tags: ["report", "financial", "2024"],
      });

      await createTestFile(testUser._id, {
        originalName: "presentation.pptx",
        description: "Quarterly business presentation",
        tags: ["presentation", "business", "quarterly"],
      });
    });

    it("should search files by name", async () => {
      const response = await request(app)
        .get("/api/v1/files/search?q=report&type=files")
        .set("Authorization", `Bearer ${testUser.token}`)
        .expect(200);

      expect(response.body).toHaveProperty("results");
      expect(
        response.body.results.some((file: any) =>
          file.originalName.includes("report")
        )
      ).toBe(true);
    });

    it("should search files by description", async () => {
      const response = await request(app)
        .get("/api/v1/files/search?q=financial&type=files")
        .set("Authorization", `Bearer ${testUser.token}`)
        .expect(200);

      expect(
        response.body.results.some((file: any) =>
          file.description?.includes("financial")
        )
      ).toBe(true);
    });

    it("should search files by tags", async () => {
      const response = await request(app)
        .get("/api/v1/files/search?q=business&type=files")
        .set("Authorization", `Bearer ${testUser.token}`)
        .expect(200);

      expect(
        response.body.results.some((file: any) =>
          file.tags.includes("business")
        )
      ).toBe(true);
    });

    it("should limit search results", async () => {
      // Create many files
      await createTestFiles(25, testUser._id);

      const response = await request(app)
        .get("/api/v1/files/search?q=test&type=files")
        .set("Authorization", `Bearer ${testUser.token}`)
        .expect(200);

      expect(response.body.results).toHaveLength(20); // Default limit
    });

    it("should fail without search query", async () => {
      const response = await request(app)
        .get("/api/v1/files/search?type=files")
        .set("Authorization", `Bearer ${testUser.token}`)
        .expect(400);

      expect(response.body).toHaveProperty("message", "Validation failed");
    });

    it("should fail with search query too short", async () => {
      const response = await request(app)
        .get("/api/v1/files/search?q=a&type=files")
        .set("Authorization", `Bearer ${testUser.token}`)
        .expect(400);

      expect(response.body).toHaveProperty("message", "Validation failed");
    });
  });

  describe("GET /api/v1/files/admin/all (Admin Only)", () => {
    beforeEach(async () => {
      // Create files from different users
      const otherUser = await createTestUser("user");
      await createTestFiles(3, otherUser._id);
      await createTestFiles(2, testUser._id);
    });

    it("should get all files for admin", async () => {
      const response = await request(app)
        .get("/api/v1/files/admin/all?page=1&limit=10")
        .set("Authorization", `Bearer ${adminUser.token}`)
        .expect(200);

      expect(response.body).toHaveProperty("data");
      expect(response.body).toHaveProperty("pagination");
      expect(response.body.data.length).toBeGreaterThan(0);
    });

    it("should filter files by user", async () => {
      const response = await request(app)
        .get(`/api/v1/files/admin/all?uploadedBy=${testUser._id}`)
        .set("Authorization", `Bearer ${adminUser.token}`)
        .expect(200);

      expect(
        response.body.data.every(
          (file: any) => file.uploadedBy === testUser._id
        )
      ).toBe(true);
    });

    it("should fail for non-admin users", async () => {
      const response = await request(app)
        .get("/api/v1/files/admin/all")
        .set("Authorization", `Bearer ${testUser.token}`)
        .expect(403);

      expect(response.body).toHaveProperty(
        "message",
        "Insufficient permissions"
      );
    });

    it("should fail without authentication", async () => {
      const response = await request(app)
        .get("/api/v1/files/admin/all")
        .expect(401);

      expect(response.body).toHaveProperty(
        "message",
        "Authorization header required"
      );
    });
  });

  describe("Rate Limiting", () => {
    it("should enforce rate limiting on file uploads", async () => {
      const filePath = path.join(__dirname, "../fixtures/rate-test.txt");
      fs.writeFileSync(filePath, "Rate limit test file");

      // Make multiple upload requests to trigger rate limiting
      for (let i = 0; i < 11; i++) {
        const response = await request(app)
          .post("/api/v1/files/upload")
          .set("Authorization", `Bearer ${testUser.token}`)
          .attach("file", filePath)
          .field("description", `Rate test ${i}`);

        if (i < 10) {
          expect(response.status).toBe(201);
        } else {
          expect(response.status).toBe(429); // Rate limited
          expect(response.body.message).toContain("Too many file uploads");
        }
      }

      // Clean up
      fs.unlinkSync(filePath);
    });

    it("should enforce rate limiting on search", async () => {
      // Make multiple search requests to trigger rate limiting
      for (let i = 0; i < 31; i++) {
        const response = await request(app)
          .get(`/api/v1/files/search?q=test${i}&type=files`)
          .set("Authorization", `Bearer ${testUser.token}`);

        if (i < 30) {
          expect(response.status).toBe(200);
        } else {
          expect(response.status).toBe(429); // Rate limited
          expect(response.body.message).toContain("Too many search requests");
        }
      }
    });
  });
});
