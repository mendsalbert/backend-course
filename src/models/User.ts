import mongoose, { Document, Schema } from "mongoose";
import bcrypt from "bcrypt";

// TypeScript interfaces for type safety
export interface IUser extends Document {
  name: string;
  email: string;
  age: number;
  password: string;
  role: "user" | "admin" | "moderator";
  isActive: boolean;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

export interface CreateUserDto {
  name: string;
  email: string;
  age: number;
  password: string;
  role?: "user" | "admin" | "moderator";
}

export interface UpdateUserDto {
  name?: string;
  email?: string;
  age?: number;
  password?: string;
  role?: "user" | "admin" | "moderator";
  isActive?: boolean;
}

export interface LoginDto {
  email: string;
  password: string;
}

// Mongoose Schema
const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters long"],
      maxlength: [50, "Name cannot exceed 50 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      lowercase: true,
      trim: true,
      unique: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        "Please enter a valid email address",
      ],
    },
    age: {
      type: Number,
      required: [true, "Age is required"],
      min: [0, "Age cannot be negative"],
      max: [120, "Age cannot exceed 120"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters long"],
    },
    role: {
      type: String,
      enum: ["user", "admin", "moderator"],
      default: "user",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLogin: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Index for better query performance
userSchema.index({ name: 1 });
userSchema.index({ role: 1 });

// Virtual for full user info
userSchema.virtual("fullInfo").get(function () {
  return `${this.name} (${this.email}) - Age: ${this.age}`;
});

// Pre-save middleware to hash password
userSchema.pre("save", async function (this: IUser, next: any) {
  if (this.age < 0) {
    next(new Error("Age cannot be negative"));
  }

  // Only hash the password if it has been modified (or is new)
  if (!this.isModified("password")) return next();

  try {
    // Hash password with cost of 12
    const hashedPassword = await bcrypt.hash(this.password, 12);
    this.password = hashedPassword;
    next();
  } catch (error) {
    next(error);
  }
});

// Method to compare password
(userSchema.methods as any).comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, (this as any).password);
};

// Static method to find users by age range
(userSchema.statics as any).findByAgeRange = function (
  this: any,
  minAge: number,
  maxAge: number
) {
  return this.find({ age: { $gte: minAge, $lte: maxAge } });
};

// Instance method to check if user is adult
(userSchema.methods as any).isAdult = function (this: IUser): boolean {
  return this.age >= 18;
};

export const User = mongoose.model<IUser>("User", userSchema);
