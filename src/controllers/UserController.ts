import { Request, Response } from "express";
import { User } from "../models/User";

export class UserController {
  // GET /api/v1/users
  public getAllUsers = async (_req: Request, res: Response): Promise<void> => {
    try {
      const users = await User.find().sort({ createdAt: -1 });

      res.status(200).json({
        success: true,
        data: users,
        count: users.length,
        message: "Users retrieved from database successfully",
      });
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({
        success: false,
        error:
          "Database not available. Please run 'npm run setup:mongodb' to set up MongoDB.",
      });
    }
  };

  // GET /api/v1/users/:id
  public getUserById = async (req: Request, res: Response): Promise<void> => {
    try {
      const id = req.params["id"];

      if (!id) {
        res.status(400).json({
          success: false,
          error: "User ID is required",
        });
        return;
      }

      const user = await User.findById(id);

      if (!user) {
        res.status(404).json({
          success: false,
          error: "User not found",
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: user,
        message: "User retrieved from database successfully",
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({
        success: false,
        error: "Failed to fetch user from database",
      });
    }
  };

  // POST /api/v1/users
  public createUser = async (req: Request, res: Response): Promise<void> => {
    try {
      const { name, email, age } = req.body;

      if (!name || !email || !age) {
        res.status(400).json({
          success: false,
          error: "Name, email, and age are required",
        });
        return;
      }

      const newUser = new User({
        name,
        email,
        age: typeof age === "string" ? parseInt(age) : age,
      });

      const savedUser = await newUser.save();

      res.status(201).json({
        success: true,
        data: savedUser,
        message: "User created in database successfully",
      });
    } catch (error: any) {
      console.error("Error creating user:", error);

      if (error.name === "ValidationError") {
        res.status(400).json({
          success: false,
          error: "Validation failed",
          details: "Check your input data",
        });
        return;
      }

      res.status(500).json({
        success: false,
        error: "Failed to create user in database",
      });
    }
  };

  // PUT /api/v1/users/:id
  public updateUser = async (req: Request, res: Response): Promise<void> => {
    try {
      const id = req.params["id"];
      const updateData = req.body;

      if (!id) {
        res.status(400).json({
          success: false,
          error: "User ID is required",
        });
        return;
      }

      const updatedUser = await User.findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true,
      });

      if (!updatedUser) {
        res.status(404).json({
          success: false,
          error: "User not found",
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: updatedUser,
        message: "User updated in database successfully",
      });
    } catch (error: any) {
      console.error("Error updating user:", error);
      res.status(500).json({
        success: false,
        error: "Failed to update user in database",
      });
    }
  };

  // DELETE /api/v1/users/:id
  public deleteUser = async (req: Request, res: Response): Promise<void> => {
    try {
      const id = req.params["id"];

      if (!id) {
        res.status(400).json({
          success: false,
          error: "User ID is required",
        });
        return;
      }

      const deletedUser = await User.findByIdAndDelete(id);

      if (!deletedUser) {
        res.status(404).json({
          success: false,
          error: "User not found",
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: deletedUser,
        message: "User deleted from database successfully",
      });
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({
        success: false,
        error: "Failed to delete user from database",
      });
    }
  };

  // GET /api/v1/users/search?q=searchTerm
  public searchUsers = async (req: Request, res: Response): Promise<void> => {
    try {
      const { q } = req.query;

      if (!q || typeof q !== "string") {
        res.status(400).json({
          success: false,
          error: "Search query is required",
        });
        return;
      }

      const searchRegex = new RegExp(q, "i");
      const users = await User.find({
        $or: [{ name: searchRegex }, { email: searchRegex }],
      }).sort({ createdAt: -1 });

      res.status(200).json({
        success: true,
        data: users,
        count: users.length,
        query: q,
        message: "Search completed successfully",
      });
    } catch (error) {
      console.error("Error searching users:", error);
      res.status(500).json({
        success: false,
        error: "Failed to search users in database",
      });
    }
  };

  // GET /api/v1/users/age-range?min=18&max=30
  public getUsersByAgeRange = async (
    req: Request,
    res: Response
  ): Promise<void> => {
    try {
      const { min, max } = req.query;

      const minAge = min ? parseInt(min as string) : 0;
      const maxAge = max ? parseInt(max as string) : 120;

      if (isNaN(minAge) || isNaN(maxAge)) {
        res.status(400).json({
          success: false,
          error: "Invalid age range parameters",
        });
        return;
      }

      const users = await User.find({
        age: { $gte: minAge, $lte: maxAge },
      }).sort({ age: 1 });

      res.status(200).json({
        success: true,
        data: users,
        count: users.length,
        ageRange: { min: minAge, max: maxAge },
        message: "Age range query completed successfully",
      });
    } catch (error) {
      console.error("Error fetching users by age range:", error);
      res.status(500).json({
        success: false,
        error: "Failed to fetch users by age range from database",
      });
    }
  };
}
