import { Router, Request, Response } from "express";
import { File, CreateFileDto, UpdateFileDto } from "../models/File";
import { authenticate, authorize } from "../middleware/auth";
import {
  uploadSingle,
  uploadMultiple,
  handleUploadError,
} from "../middleware/upload";
import { uploadLimiter, searchLimiter } from "../middleware/rateLimit";
import {
  validateFileUpload,
  validatePagination,
  validateSorting,
  validateFiltering,
  validateSearch,
  validateMongoId,
  handleValidationErrors,
} from "../middleware/validation";
import {
  buildQueryOptions,
  createPaginationResponse,
} from "../utils/queryHelpers";
import fs from "fs";
import path from "path";

const router = Router();

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

/**
 * @swagger
 * /api/v1/files/upload:
 *   post:
 *     summary: Upload a single file
 *     description: Upload a single file with optional metadata (requires authentication)
 *     tags: [Files]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: File to upload (max 5MB)
 *               description:
 *                 type: string
 *                 description: Optional description of the file
 *                 example: "A text document containing important notes"
 *               tags:
 *                 type: string
 *                 description: JSON string of tags array
 *                 example: '["documents", "notes", "important"]'
 *               isPublic:
 *                 type: string
 *                 description: Whether the file should be public (true/false)
 *                 example: "false"
 *     responses:
 *       201:
 *         description: File uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "File uploaded successfully"
 *                 file:
 *                   $ref: '#/components/schemas/File'
 *       400:
 *         description: Bad request - validation error or no file uploaded
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized - authentication required
 *       413:
 *         description: File too large - exceeds 5MB limit
 *       500:
 *         description: Internal server error
 */
// Upload single file
router.post(
  "/upload",
  uploadLimiter,
  authenticate,
  uploadSingle("file"),
  validateFileUpload,
  handleValidationErrors,
  async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.file) {
        res.status(400).json({ message: "No file uploaded" });
        return;
      }

      const fileData: CreateFileDto = {
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        path: req.file.path,
        description: req.body.description,
        tags: req.body.tags ? JSON.parse(req.body.tags) : [],
        uploadedBy: req.user!.userId,
        isPublic: req.body.isPublic === "true",
      };

      const file = new File(fileData);
      await file.save();

      res.status(201).json({
        message: "File uploaded successfully",
        file: {
          _id: file._id,
          filename: file.filename,
          originalName: file.originalName,
          size: file.size,
          mimetype: file.mimetype,
          description: file.description,
          tags: file.tags,
          isPublic: file.isPublic,
          uploadedBy: file.uploadedBy,
          createdAt: file.createdAt,
        },
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      res
        .status(500)
        .json({ message: "File upload failed", error: errorMessage });
    }
  }
);

/**
 * @swagger
 * /api/v1/files/upload-multiple:
 *   post:
 *     summary: Upload multiple files
 *     description: Upload up to 5 files with optional metadata (requires authentication)
 *     tags: [Files]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               files:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *                 description: Files to upload (max 5 files, 5MB each)
 *               description:
 *                 type: string
 *                 description: Optional description for all files
 *                 example: "Multiple documents for project"
 *               tags:
 *                 type: string
 *                 description: JSON string of tags array
 *                 example: '["documents", "project", "batch"]'
 *               isPublic:
 *                 type: string
 *                 description: Whether the files should be public (true/false)
 *                 example: "false"
 *     responses:
 *       201:
 *         description: Files uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Files uploaded successfully"
 *                 files:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/File'
 *                 count:
 *                   type: integer
 *                   description: Number of files uploaded
 *       400:
 *         description: Bad request - validation error or no files uploaded
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized - authentication required
 *       413:
 *         description: Files too large or too many files
 *       500:
 *         description: Internal server error
 */
// Upload multiple files
router.post(
  "/upload-multiple",
  uploadLimiter,
  authenticate,
  uploadMultiple("files", 5),
  validateFileUpload,
  handleValidationErrors,
  async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.files || req.files.length === 0) {
        res.status(400).json({ message: "No files uploaded" });
        return;
      }

      const files = req.files as Express.Multer.File[];
      const uploadedFiles = [];

      for (const file of files) {
        const fileData: CreateFileDto = {
          filename: file.filename,
          originalName: file.originalname,
          mimetype: file.mimetype,
          size: file.size,
          path: file.path,
          description: req.body.description,
          tags: req.body.tags ? JSON.parse(req.body.tags) : [],
          uploadedBy: req.user!.userId,
          isPublic: req.body.isPublic === "true",
        };

        const newFile = new File(fileData);
        await newFile.save();
        uploadedFiles.push(newFile);
      }

      res.status(201).json({
        message: `${uploadedFiles.length} files uploaded successfully`,
        files: uploadedFiles.map((file) => ({
          _id: file._id,
          filename: file.filename,
          originalName: file.originalName,
          size: file.size,
          mimetype: file.mimetype,
          description: file.description,
          tags: file.tags,
          isPublic: file.isPublic,
          uploadedBy: file.uploadedBy,
          createdAt: file.createdAt,
        })),
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      res
        .status(500)
        .json({ message: "Multiple file upload failed", error: errorMessage });
    }
  }
);

/**
 * @swagger
 * /api/v1/files:
 *   get:
 *     summary: Get all files with pagination, filtering, and sorting
 *     description: Retrieve files with advanced query options (requires authentication)
 *     tags: [Files]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *         description: Number of items per page
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           default: createdAt
 *         description: Field to sort by
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort order
 *       - in: query
 *         name: uploadedBy
 *         schema:
 *           type: string
 *         description: Filter by user ID who uploaded the file
 *       - in: query
 *         name: isPublic
 *         schema:
 *           type: string
 *           enum: [true, false]
 *         description: Filter by public/private status
 *       - in: query
 *         name: tags
 *         schema:
 *           type: string
 *         description: Filter by tags (comma-separated)
 *       - in: query
 *         name: mimetype
 *         schema:
 *           type: string
 *         description: Filter by MIME type
 *     responses:
 *       200:
 *         description: Files retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/File'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     currentPage:
 *                       type: integer
 *                     totalPages:
 *                       type: integer
 *                     totalItems:
 *                       type: integer
 *                     itemsPerPage:
 *                       type: integer
 *                     hasNextPage:
 *                       type: boolean
 *                     hasPrevPage:
 *                       type: boolean
 *                     nextPage:
 *                       type: integer
 *                       nullable: true
 *                     prevPage:
 *                       type: integer
 *                       nullable: true
 *       401:
 *         description: Unauthorized - authentication required
 *       500:
 *         description: Internal server error
 */
// Get all files with pagination, filtering, and sorting
router.get(
  "/",
  authenticate,
  validatePagination,
  validateSorting,
  validateFiltering,
  handleValidationErrors,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const allowedFilterFields = [
        "uploadedBy",
        "isPublic",
        "tags",
        "mimetype",
      ];
      const queryOptions = buildQueryOptions(
        req,
        allowedFilterFields,
        "createdAt"
      );

      // Build MongoDB query
      let query: any = {};

      // Add filters
      if (queryOptions.filter["uploadedBy"]) {
        query.uploadedBy = queryOptions.filter["uploadedBy"];
      }
      if (queryOptions.filter["isPublic"] !== undefined) {
        query.isPublic = queryOptions.filter["isPublic"] === "true";
      }
      if (queryOptions.filter["tags"]) {
        query.tags = { $in: queryOptions.filter["tags"].split(",") };
      }
      if (queryOptions.filter["mimetype"]) {
        query.mimetype = queryOptions.filter["mimetype"];
      }

      // Only show user's own files or public files
      if (req.user!.role !== "admin") {
        query.$or = [{ uploadedBy: req.user!.userId }, { isPublic: true }];
      }

      // Execute query with pagination and sorting
      const [files, total] = await Promise.all([
        File.find(query)
          .sort({ [queryOptions.sort.field]: queryOptions.sort.order })
          .skip(queryOptions.pagination.skip)
          .limit(queryOptions.pagination.limit)
          .populate("uploadedBy", "name email")
          .select("-path"),
        File.countDocuments(query),
      ]);

      const response = createPaginationResponse(
        files,
        total,
        queryOptions.pagination
      );
      res.json(response);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      res
        .status(500)
        .json({ message: "Failed to get files", error: errorMessage });
    }
  }
);

/**
 * @swagger
 * /api/v1/files/{fileId}:
 *   get:
 *     summary: Get file by ID
 *     description: Retrieve a specific file by its ID (requires authentication)
 *     tags: [Files]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: fileId
 *         required: true
 *         schema:
 *           type: string
 *           pattern: '^[0-9a-fA-F]{24}$'
 *         description: MongoDB ObjectId of the file
 *     responses:
 *       200:
 *         description: File retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/File'
 *       400:
 *         description: Bad request - invalid file ID format
 *       401:
 *         description: Unauthorized - authentication required
 *       403:
 *         description: Forbidden - access denied to private file
 *       404:
 *         description: File not found
 *       500:
 *         description: Internal server error
 */
// Get file by ID
router.get(
  "/:fileId",
  authenticate,
  validateMongoId("fileId"),
  handleValidationErrors,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const file = await File.findById(req.params["fileId"])
        .populate("uploadedBy", "name email")
        .select("-path");

      if (!file) {
        res.status(404).json({ message: "File not found" });
        return;
      }

      // Check if user can access this file
      if (
        !file.isPublic &&
        file.uploadedBy.toString() !== req.user!.userId &&
        req.user!.role !== "admin"
      ) {
        res.status(403).json({ message: "Access denied" });
        return;
      }

      res.json({ file });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      res
        .status(500)
        .json({ message: "Failed to get file", error: errorMessage });
    }
  }
);

// Download file
router.get(
  "/:fileId/download",
  authenticate,
  validateMongoId("fileId"),
  handleValidationErrors,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const file = await File.findById(req.params["fileId"]);

      if (!file) {
        res.status(404).json({ message: "File not found" });
        return;
      }

      // Check if user can access this file
      if (
        !file.isPublic &&
        file.uploadedBy.toString() !== req.user!.userId &&
        req.user!.role !== "admin"
      ) {
        res.status(403).json({ message: "Access denied" });
        return;
      }

      // Check if file exists on disk
      if (!fs.existsSync(file.path)) {
        res.status(404).json({ message: "File not found on disk" });
        return;
      }

      // Increment download count - TODO: Implement this method in File model
      // await file.incrementDownload();

      // Set headers and send file
      res.setHeader("Content-Type", file.mimetype);
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${file.originalName}"`
      );
      res.sendFile(file.path);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      res
        .status(500)
        .json({ message: "Failed to download file", error: errorMessage });
    }
  }
);

/**
 * @swagger
 * /api/v1/files/{fileId}:
 *   put:
 *     summary: Update file metadata
 *     description: Update file description, tags, and public status (requires authentication)
 *     tags: [Files]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: fileId
 *         required: true
 *         schema:
 *           type: string
 *           pattern: '^[0-9a-fA-F]{24}$'
 *         description: MongoDB ObjectId of the file
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateFileRequest'
 *     responses:
 *       200:
 *         description: File updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "File updated successfully"
 *                 file:
 *                   $ref: '#/components/schemas/File'
 *       400:
 *         description: Bad request - validation error or invalid file ID
 *       401:
 *         description: Unauthorized - authentication required
 *       403:
 *         description: Forbidden - user doesn't own the file
 *       404:
 *         description: File not found
 *       500:
 *         description: Internal server error
 */
// Update file metadata
router.put(
  "/:fileId",
  authenticate,
  validateMongoId("fileId"),
  validateFileUpload,
  handleValidationErrors,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const file = await File.findById(req.params["fileId"]);

      if (!file) {
        res.status(404).json({ message: "File not found" });
        return;
      }

      // Check if user owns this file or is admin
      if (
        file.uploadedBy.toString() !== req.user!.userId &&
        req.user!.role !== "admin"
      ) {
        res.status(403).json({ message: "Access denied" });
        return;
      }

      const updateData: UpdateFileDto = {};
      if (req.body.description !== undefined)
        updateData.description = req.body.description;
      if (req.body.tags !== undefined)
        updateData.tags = JSON.parse(req.body.tags);
      if (req.body.isPublic !== undefined)
        updateData.isPublic = req.body.isPublic === "true";

      const updatedFile = await File.findByIdAndUpdate(
        req.params["fileId"],
        updateData,
        { new: true, runValidators: true }
      )
        .populate("uploadedBy", "name email")
        .select("-path");

      res.json({
        message: "File updated successfully",
        file: updatedFile,
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      res
        .status(500)
        .json({ message: "Failed to update file", error: errorMessage });
    }
  }
);

/**
 * @swagger
 * /api/v1/files/{fileId}:
 *   delete:
 *     summary: Delete file
 *     description: Delete a file from the system and disk (requires authentication)
 *     tags: [Files]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: fileId
 *         required: true
 *         schema:
 *           type: string
 *           pattern: '^[0-9a-fA-F]{24}$'
 *         description: MongoDB ObjectId of the file
 *     responses:
 *       200:
 *         description: File deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "File deleted successfully"
 *       400:
 *         description: Bad request - invalid file ID format
 *       401:
 *         description: Unauthorized - authentication required
 *       403:
 *         description: Forbidden - user doesn't own the file
 *       404:
 *         description: File not found
 *       500:
 *         description: Internal server error
 */
// Delete file
router.delete(
  "/:fileId",
  authenticate,
  validateMongoId("fileId"),
  handleValidationErrors,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const file = await File.findById(req.params["fileId"]);

      if (!file) {
        res.status(404).json({ message: "File not found" });
        return;
      }

      // Check if user owns this file or is admin
      if (
        file.uploadedBy.toString() !== req.user!.userId &&
        req.user!.role !== "admin"
      ) {
        res.status(403).json({ message: "Access denied" });
        return;
      }

      // Delete file from disk
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }

      // Delete file record from database
      await File.findByIdAndDelete(req.params["fileId"]);

      res.json({ message: "File deleted successfully" });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      res
        .status(500)
        .json({ message: "Failed to delete file", error: errorMessage });
    }
  }
);

/**
 * @swagger
 * /api/v1/files/search:
 *   get:
 *     summary: Search files
 *     description: Search files by name, description, or tags (requires authentication)
 *     tags: [Files]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *         description: Search query string
 *         example: "document"
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [all, files]
 *           default: all
 *         description: Type of content to search
 *     responses:
 *       200:
 *         description: Search completed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 query:
 *                   type: string
 *                   description: The search query that was executed
 *                 type:
 *                   type: string
 *                   description: Type of content searched
 *                 results:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       type:
 *                         type: string
 *                         description: Type of result (file)
 *                       _id:
 *                         type: string
 *                       filename:
 *                         type: string
 *                       originalName:
 *                         type: string
 *                       mimetype:
 *                         type: string
 *                       size:
 *                         type: integer
 *                       description:
 *                         type: string
 *                       tags:
 *                         type: array
 *                         items:
 *                           type: string
 *                       uploadedBy:
 *                         type: object
 *                         properties:
 *                           _id:
 *                             type: string
 *                           name:
 *                             type: string
 *                           email:
 *                             type: string
 *                       isPublic:
 *                         type: boolean
 *                       createdAt:
 *                         type: string
 *                         format: date-time
 *                 total:
 *                   type: integer
 *                   description: Total number of results found
 *       400:
 *         description: Bad request - search query is required
 *       401:
 *         description: Unauthorized - authentication required
 *       500:
 *         description: Internal server error
 */
// Search files
router.get(
  "/search",
  searchLimiter,
  authenticate,
  validateSearch,
  handleValidationErrors,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { q: query, type = "all" } = req.query;
      const searchQuery = query as string;

      let searchResults: any[] = [];

      if (type === "files" || type === "all") {
        const fileQuery = {
          $and: [
            {
              $or: [
                { originalName: { $regex: searchQuery, $options: "i" } },
                { description: { $regex: searchQuery, $options: "i" } },
                { tags: { $in: [new RegExp(searchQuery, "i")] } },
              ],
            },
            {
              $or: [{ uploadedBy: req.user!.userId }, { isPublic: true }],
            },
          ],
        };

        if (req.user!.role === "admin") {
          (fileQuery.$and as any[])[1] = {};
        }

        const files = await File.find(fileQuery)
          .populate("uploadedBy", "name email")
          .select("-path")
          .limit(20);

        searchResults.push(
          ...files.map((file) => ({ ...file.toObject(), type: "file" }))
        );
      }

      res.json({
        query: searchQuery,
        type,
        results: searchResults,
        total: searchResults.length,
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      res.status(500).json({ message: "Search failed", error: errorMessage });
    }
  }
);

/**
 * @swagger
 * /api/v1/files/admin/all:
 *   get:
 *     summary: Get all files (Admin only)
 *     description: Retrieve all files in the system with advanced filtering (admin access required)
 *     tags: [Files, Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *         description: Number of items per page
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           default: createdAt
 *         description: Field to sort by
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort order
 *       - in: query
 *         name: uploadedBy
 *         schema:
 *           type: string
 *         description: Filter by user ID who uploaded the file
 *       - in: query
 *         name: isPublic
 *         schema:
 *           type: string
 *           enum: [true, false]
 *         description: Filter by public/private status
 *       - in: query
 *         name: tags
 *         schema:
 *           type: string
 *         description: Filter by tags (comma-separated)
 *       - in: query
 *         name: mimetype
 *         schema:
 *           type: string
 *         description: Filter by MIME type
 *     responses:
 *       200:
 *         description: Files retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/File'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     currentPage:
 *                       type: integer
 *                     totalPages:
 *                       type: integer
 *                     totalItems:
 *                       type: integer
 *                     itemsPerPage:
 *                       type: integer
 *                     hasNextPage:
 *                       type: boolean
 *                     hasPrevPage:
 *                       type: boolean
 *                     nextPage:
 *                       type: integer
 *                       nullable: true
 *                     prevPage:
 *                       type: integer
 *                       nullable: true
 *       401:
 *         description: Unauthorized - authentication required
 *       403:
 *         description: Forbidden - admin access required
 *       500:
 *         description: Internal server error
 */
// Admin: Get all files (admin only)
router.get(
  "/admin/all",
  authenticate,
  authorize("admin"),
  validatePagination,
  validateSorting,
  validateFiltering,
  handleValidationErrors,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const allowedFilterFields = [
        "uploadedBy",
        "isPublic",
        "tags",
        "mimetype",
      ];
      const queryOptions = buildQueryOptions(
        req,
        allowedFilterFields,
        "createdAt"
      );

      let query: any = {};

      // Add filters
      if (queryOptions.filter["uploadedBy"]) {
        query.uploadedBy = queryOptions.filter["uploadedBy"];
      }
      if (queryOptions.filter["isPublic"] !== undefined) {
        query.isPublic = queryOptions.filter["isPublic"] === "true";
      }
      if (queryOptions.filter["tags"]) {
        query.tags = { $in: queryOptions.filter["tags"].split(",") };
      }
      if (queryOptions.filter["mimetype"]) {
        query.mimetype = queryOptions.filter["mimetype"];
      }

      const [files, total] = await Promise.all([
        File.find(query)
          .sort({ [queryOptions.sort.field]: queryOptions.sort.order })
          .skip(queryOptions.pagination.skip)
          .limit(queryOptions.pagination.limit)
          .populate("uploadedBy", "name email")
          .select("-path"),
        File.countDocuments(query),
      ]);

      const response = createPaginationResponse(
        files,
        total,
        queryOptions.pagination
      );
      res.json(response);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      res
        .status(500)
        .json({ message: "Failed to get files", error: errorMessage });
    }
  }
);

// Error handling for file uploads
router.use(handleUploadError);

export { router as fileRoutes };
