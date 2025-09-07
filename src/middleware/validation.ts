import {
  body,
  param,
  query,
  validationResult,
  ValidationChain,
} from "express-validator";
import { Request, Response, NextFunction } from "express";

// Validation result handler
export const handleValidationErrors = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: "Validation failed",
      errors: errors.array().map((error) => ({
        field: error.type === "field" ? error.path : "unknown",
        message: error.msg,
        value: error.type === "field" ? (error as any).value : undefined,
      })),
    });
  }
  return next();
};

// User registration validation
export const validateUserRegistration: ValidationChain[] = [
  body("name")
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage("Name must be between 2 and 50 characters")
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage("Name can only contain letters and spaces"),

  body("email")
    .isEmail()
    .withMessage("Please provide a valid email address")
    .normalizeEmail(),

  body("age")
    .isInt({ min: 0, max: 120 })
    .withMessage("Age must be between 0 and 120"),

  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters long")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage(
      "Password must contain at least one lowercase letter, one uppercase letter, and one number"
    ),

  body("role")
    .optional()
    .isIn(["user", "admin", "moderator"])
    .withMessage("Role must be user, admin, or moderator"),
];

// User login validation
export const validateUserLogin: ValidationChain[] = [
  body("email")
    .isEmail()
    .withMessage("Please provide a valid email address")
    .normalizeEmail(),

  body("password").notEmpty().withMessage("Password is required"),
];

// User profile update validation
export const validateProfileUpdate: ValidationChain[] = [
  body("name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage("Name must be between 2 and 50 characters")
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage("Name can only contain letters and spaces"),

  body("age")
    .optional()
    .isInt({ min: 0, max: 120 })
    .withMessage("Age must be between 0 and 120"),
];

// User role update validation
export const validateRoleUpdate: ValidationChain[] = [
  param("userId").isMongoId().withMessage("Invalid user ID format"),

  body("role")
    .isIn(["user", "admin", "moderator"])
    .withMessage("Role must be user, admin, or moderator"),
];

// Pagination validation
export const validatePagination: ValidationChain[] = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer"),

  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("Limit must be between 1 and 100"),
];

// Sorting validation
export const validateSorting: ValidationChain[] = [
  query("sortBy")
    .optional()
    .isString()
    .withMessage("Sort field must be a string"),

  query("sortOrder")
    .optional()
    .isIn(["asc", "desc"])
    .withMessage("Sort order must be asc or desc"),
];

// Filter validation
export const validateFiltering: ValidationChain[] = [
  query("name")
    .optional()
    .isString()
    .withMessage("Name filter must be a string"),

  query("email")
    .optional()
    .isEmail()
    .withMessage("Email filter must be a valid email"),

  query("role")
    .optional()
    .isIn(["user", "admin", "moderator"])
    .withMessage("Role filter must be user, admin, or moderator"),

  query("age")
    .optional()
    .matches(/^\d+:\d+$|^\d+$/)
    .withMessage("Age filter must be a number or range (e.g., 18:65)"),
];

// File upload validation
export const validateFileUpload: ValidationChain[] = [
  body("description")
    .optional()
    .isString()
    .isLength({ max: 500 })
    .withMessage("Description must be a string with maximum 500 characters"),

  body("tags").optional().isArray().withMessage("Tags must be an array"),

  body("tags.*")
    .optional()
    .isString()
    .isLength({ max: 50 })
    .withMessage("Each tag must be a string with maximum 50 characters"),
];

// Search validation
export const validateSearch: ValidationChain[] = [
  query("q")
    .notEmpty()
    .withMessage("Search query is required")
    .isLength({ min: 2, max: 100 })
    .withMessage("Search query must be between 2 and 100 characters"),

  query("type")
    .optional()
    .isIn(["users", "files", "all"])
    .withMessage("Search type must be users, files, or all"),
];

// MongoDB ID validation
export const validateMongoId = (paramName: string): ValidationChain[] => [
  param(paramName).isMongoId().withMessage(`Invalid ${paramName} format`),
];

// Generic string validation
export const validateString = (
  fieldName: string,
  minLength: number = 1,
  maxLength: number = 100
): ValidationChain[] => [
  body(fieldName)
    .trim()
    .isLength({ min: minLength, max: maxLength })
    .withMessage(
      `${fieldName} must be between ${minLength} and ${maxLength} characters`
    ),
];

// Generic email validation
export const validateEmail = (
  fieldName: string = "email"
): ValidationChain[] => [
  body(fieldName)
    .isEmail()
    .withMessage(`Please provide a valid ${fieldName}`)
    .normalizeEmail(),
];

// Generic number validation
export const validateNumber = (
  fieldName: string,
  min?: number,
  max?: number
): ValidationChain[] => {
  const validators: ValidationChain[] = [
    body(fieldName).isNumeric().withMessage(`${fieldName} must be a number`),
  ];

  if (min !== undefined) {
    validators.push(
      body(fieldName)
        .isInt({ min })
        .withMessage(`${fieldName} must be at least ${min}`)
    );
  }

  if (max !== undefined) {
    validators.push(
      body(fieldName)
        .isInt({ max })
        .withMessage(`${fieldName} must be at most ${max}`)
    );
  }

  return validators;
};
