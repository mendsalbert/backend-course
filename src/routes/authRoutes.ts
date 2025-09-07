import { Router, Request, Response } from "express";
import { User, CreateUserDto, LoginDto } from "../models/User";
import { generateToken } from "../utils/jwt";
import { authenticate, authorize } from "../middleware/auth";
import { authLimiter } from "../middleware/rateLimit";
import {
  validateUserRegistration,
  validateUserLogin,
  validateProfileUpdate,
  validateRoleUpdate,
  validatePagination,
  validateSorting,
  validateFiltering,
  handleValidationErrors,
} from "../middleware/validation";

const router = Router();

/**
 * @swagger
 * /api/v1/auth/register:
 *   post:
 *     summary: Register a new user
 *     description: Create a new user account with the provided information
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RegisterRequest'
 *     responses:
 *       201:
 *         description: User registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 $ref: '#/components/schemas/AuthResponse'
 *       400:
 *         description: Bad request - validation error or user already exists
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       429:
 *         description: Too many requests - rate limit exceeded
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

// Register new user
router.post(
  "/register",
  authLimiter,
  validateUserRegistration,
  handleValidationErrors,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const userData: CreateUserDto = req.body;

      // Check if user already exists
      const existingUser = await User.findOne({ email: userData.email });
      if (existingUser) {
        res.status(400).json({ message: "User already exists" });
        return;
      }

      // Create new user
      const user = new User(userData);
      await user.save();

      // Generate token
      const token = generateToken({
        userId: (user._id as any).toString(),
        email: user.email,
        role: user.role,
      });

      // Return user data (without password) and token
      const userResponse = {
        _id: user._id,
        name: user.name,
        email: user.email,
        age: user.age,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt,
      };

      res.status(201).json({
        message: "User registered successfully",
        user: userResponse,
        token,
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      res
        .status(500)
        .json({ message: "Registration failed", error: errorMessage });
    }
  }
);

/**
 * @swagger
 * /api/v1/auth/login:
 *   post:
 *     summary: Authenticate user and get access token
 *     description: Login with email and password to receive a JWT token for accessing protected endpoints
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *       401:
 *         description: Unauthorized - invalid credentials
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       429:
 *         description: Too many requests - rate limit exceeded
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

// Login user
router.post(
  "/login",
  authLimiter,
  validateUserLogin,
  handleValidationErrors,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, password }: LoginDto = req.body;

      // Find user by email
      const user = await User.findOne({ email });
      if (!user || !user.isActive) {
        res.status(401).json({ message: "Invalid credentials" });
        return;
      }

      // Check password
      const isPasswordValid = await user.comparePassword(password);
      if (!isPasswordValid) {
        res.status(401).json({ message: "Invalid credentials" });
        return;
      }

      // Update last login
      user.lastLogin = new Date();
      await user.save();

      // Generate token
      const token = generateToken({
        userId: (user._id as any).toString(),
        email: user.email,
        role: user.role,
      });

      // Return user data (without password) and token
      const userResponse = {
        _id: user._id,
        name: user.name,
        email: user.email,
        age: user.age,
        role: user.role,
        isActive: user.isActive,
        lastLogin: user.lastLogin,
        createdAt: user.createdAt,
      };

      res.json({
        message: "Login successful",
        user: userResponse,
        token,
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      res.status(500).json({ message: "Login failed", error: errorMessage });
    }
  }
);

/**
 * @swagger
 * /api/v1/auth/profile:
 *   get:
 *     summary: Get current user profile
 *     description: Retrieve the profile information of the currently authenticated user
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profile retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         description: Unauthorized - authentication required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: User not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

// Get current user profile (protected route)
router.get(
  "/profile",
  authenticate,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const user = await User.findById(req.user!.userId).select("-password");
      if (!user) {
        res.status(404).json({ message: "User not found" });
        return;
      }

      res.json({ user });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      res
        .status(500)
        .json({ message: "Failed to get profile", error: errorMessage });
    }
  }
);

/**
 * @swagger
 * /api/v1/auth/profile:
 *   put:
 *     summary: Update current user profile
 *     description: Update the profile information of the currently authenticated user
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProfileUpdateRequest'
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Profile updated successfully"
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       400:
 *         description: Bad request - validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized - authentication required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: User not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

// Update user profile (protected route)
router.put(
  "/profile",
  authenticate,
  validateProfileUpdate,
  handleValidationErrors,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { name, age } = req.body;
      const updateData: any = {};

      if (name !== undefined) updateData.name = name;
      if (age !== undefined) updateData.age = age;

      const user = await User.findByIdAndUpdate(req.user!.userId, updateData, {
        new: true,
        runValidators: true,
      }).select("-password");

      if (!user) {
        res.status(404).json({ message: "User not found" });
        return;
      }

      res.json({ message: "Profile updated successfully", user });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      res
        .status(500)
        .json({ message: "Failed to update profile", error: errorMessage });
    }
  }
);

/**
 * @swagger
 * /api/v1/auth/users:
 *   get:
 *     summary: Get all users (Admin only)
 *     description: Retrieve a paginated list of all users with filtering and sorting options. Admin role required.
 *     tags: [Authentication]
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
 *           enum: [name, email, role, createdAt, lastLogin]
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
 *         name: name
 *         schema:
 *           type: string
 *         description: Filter by name (partial match)
 *       - in: query
 *         name: email
 *         schema:
 *           type: string
 *         description: Filter by email (partial match)
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [user, admin, moderator]
 *         description: Filter by role
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *         description: Filter by active status
 *     responses:
 *       200:
 *         description: Users retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PaginatedUsersResponse'
 *       401:
 *         description: Unauthorized - authentication required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden - admin role required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       400:
 *         description: Bad request - validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

// Admin only: Get all users with pagination, filtering, and sorting
router.get(
  "/users",
  authenticate,
  authorize("admin"),
  validatePagination,
  validateSorting,
  validateFiltering,
  handleValidationErrors,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const queryOptions = {
        pagination: {
          page: Math.max(1, parseInt(req.query["page"] as string) || 1),
          limit: Math.min(
            100,
            Math.max(1, parseInt(req.query["limit"] as string) || 10)
          ),
          skip: 0,
        },
        sort: {
          field: (req.query["sortBy"] as string) || "createdAt",
          order: (req.query["sortOrder"] as string) === "asc" ? 1 : -1,
        },
        filter: {},
      };

      // Calculate skip
      queryOptions.pagination.skip =
        (queryOptions.pagination.page - 1) * queryOptions.pagination.limit;

      // Build MongoDB query
      let query: any = {};

      // Add filters
      if (req.query["name"]) {
        query.name = { $regex: req.query["name"], $options: "i" };
      }
      if (req.query["email"]) {
        query.email = { $regex: req.query["email"], $options: "i" };
      }
      if (req.query["role"]) {
        query.role = req.query["role"];
      }
      if (req.query["isActive"] !== undefined) {
        query.isActive = req.query["isActive"] === "true";
      }

      // Execute query with pagination and sorting
      const [users, total] = await Promise.all([
        User.find(query)
          .sort({ [queryOptions.sort.field]: queryOptions.sort.order as any })
          .skip(queryOptions.pagination.skip)
          .limit(queryOptions.pagination.limit)
          .select("-password"),
        User.countDocuments(query),
      ]);

      // Create pagination response
      const totalPages = Math.ceil(total / queryOptions.pagination.limit);
      const hasNextPage = queryOptions.pagination.page < totalPages;
      const hasPrevPage = queryOptions.pagination.page > 1;

      const response = {
        data: users,
        pagination: {
          currentPage: queryOptions.pagination.page,
          totalPages,
          totalItems: total,
          itemsPerPage: queryOptions.pagination.limit,
          hasNextPage,
          hasPrevPage,
          nextPage: hasNextPage ? queryOptions.pagination.page + 1 : null,
          prevPage: hasPrevPage ? queryOptions.pagination.page - 1 : null,
        },
      };

      res.json(response);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      res
        .status(500)
        .json({ message: "Failed to get users", error: errorMessage });
    }
  }
);

/**
 * @swagger
 * /api/v1/auth/users/{userId}/role:
 *   patch:
 *     summary: Update user role (Admin only)
 *     description: Update the role of a specific user. Admin role required.
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID to update
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RoleUpdateRequest'
 *     responses:
 *       200:
 *         description: User role updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "User role updated successfully"
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       400:
 *         description: Bad request - invalid role or validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized - authentication required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden - admin role required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: User not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

// Admin only: Update user role
router.patch(
  "/users/:userId/role",
  authenticate,
  authorize("admin"),
  validateRoleUpdate,
  handleValidationErrors,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { role } = req.body;
      const { userId } = req.params;

      if (!["user", "admin", "moderator"].includes(role)) {
        res.status(400).json({ message: "Invalid role" });
        return;
      }

      const user = await User.findByIdAndUpdate(
        userId,
        { role },
        { new: true, runValidators: true }
      ).select("-password");

      if (!user) {
        res.status(404).json({ message: "User not found" });
        return;
      }

      res.json({ message: "User role updated successfully", user });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      res
        .status(500)
        .json({ message: "Failed to update user role", error: errorMessage });
    }
  }
);

export { router as authRoutes };
