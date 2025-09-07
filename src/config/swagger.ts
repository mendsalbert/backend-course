import swaggerJsdoc from "swagger-jsdoc";

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Node.js Backend Course API",
      version: "1.0.0",
      description:
        "A comprehensive Node.js backend API built with TypeScript and Express",
      contact: {
        name: "Course Instructor",
        email: "instructor@example.com",
      },
    },
    servers: [
      {
        url: "http://localhost:3000",
        description: "Development server",
      },
      {
        url: "https://your-production-domain.com",
        description: "Production server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Enter your JWT token in the format: Bearer <token>",
        },
      },
      schemas: {
        User: {
          type: "object",
          required: ["name", "email", "age"],
          properties: {
            id: {
              type: "integer",
              description: "Unique identifier for the user",
              example: 1,
            },
            name: {
              type: "string",
              description: "User's full name",
              example: "John Doe",
            },
            email: {
              type: "string",
              format: "email",
              description: "User's email address",
              example: "john@example.com",
            },
            age: {
              type: "integer",
              minimum: 0,
              description: "User's age",
              example: 30,
            },
            createdAt: {
              type: "string",
              format: "date-time",
              description: "User creation timestamp",
            },
            updatedAt: {
              type: "string",
              format: "date-time",
              description: "User last update timestamp",
            },
          },
        },
        CreateUserRequest: {
          type: "object",
          required: ["name", "email", "age"],
          properties: {
            name: {
              type: "string",
              description: "User's full name",
              example: "John Doe",
            },
            email: {
              type: "string",
              format: "email",
              description: "User's email address",
              example: "john@example.com",
            },
            age: {
              type: "integer",
              minimum: 0,
              description: "User's age",
              example: 30,
            },
          },
        },
        UpdateUserRequest: {
          type: "object",
          properties: {
            name: {
              type: "string",
              description: "User's full name",
              example: "John Doe",
            },
            email: {
              type: "string",
              format: "email",
              description: "User's email address",
              example: "john@example.com",
            },
            age: {
              type: "integer",
              minimum: 0,
              description: "User's age",
              example: 30,
            },
          },
        },
        ApiResponse: {
          type: "object",
          properties: {
            success: {
              type: "boolean",
              description: "Indicates if the request was successful",
            },
            data: {
              description: "Response data",
            },
            message: {
              type: "string",
              description: "Response message",
            },
            count: {
              type: "integer",
              description: "Number of items returned",
            },
          },
        },
        ErrorResponse: {
          type: "object",
          properties: {
            success: {
              type: "boolean",
              example: false,
            },
            error: {
              type: "object",
              properties: {
                message: {
                  type: "string",
                  description: "Error message",
                },
                statusCode: {
                  type: "integer",
                  description: "HTTP status code",
                },
              },
            },
          },
        },
        File: {
          type: "object",
          properties: {
            _id: {
              type: "string",
              description: "Unique identifier for the file",
              example: "507f1f77bcf86cd799439011",
            },
            filename: {
              type: "string",
              description: "Generated filename on the server",
              example: "file-1234567890-123456789.txt",
            },
            originalName: {
              type: "string",
              description: "Original filename from the client",
              example: "document.txt",
            },
            mimetype: {
              type: "string",
              description: "MIME type of the file",
              example: "text/plain",
            },
            size: {
              type: "integer",
              description: "File size in bytes",
              example: 1024,
            },
            description: {
              type: "string",
              description: "Optional description of the file",
              example: "A text document containing important notes",
            },
            tags: {
              type: "array",
              items: {
                type: "string",
              },
              description: "Array of tags for categorizing the file",
              example: ["documents", "notes", "important"],
            },
            uploadedBy: {
              type: "string",
              description: "ID of the user who uploaded the file",
              example: "507f1f77bcf86cd799439012",
            },
            isPublic: {
              type: "boolean",
              description: "Whether the file is publicly accessible",
              example: false,
            },
            downloadCount: {
              type: "integer",
              description: "Number of times the file has been downloaded",
              example: 0,
            },
            createdAt: {
              type: "string",
              format: "date-time",
              description: "File creation timestamp",
            },
            updatedAt: {
              type: "string",
              format: "date-time",
              description: "File last update timestamp",
            },
          },
        },
        CreateFileRequest: {
          type: "object",
          properties: {
            file: {
              type: "string",
              format: "binary",
              description: "File to upload",
            },
            description: {
              type: "string",
              description: "Optional description of the file",
              example: "A text document containing important notes",
            },
            tags: {
              type: "string",
              description: "JSON string of tags array",
              example: '["documents", "notes", "important"]',
            },
            isPublic: {
              type: "string",
              description: "Whether the file should be public (true/false)",
              example: "false",
            },
          },
        },
        UpdateFileRequest: {
          type: "object",
          properties: {
            description: {
              type: "string",
              description: "New description for the file",
              example: "Updated description",
            },
            tags: {
              type: "string",
              description: "JSON string of tags array",
              example: '["updated", "tags"]',
            },
            isPublic: {
              type: "string",
              description: "Whether the file should be public (true/false)",
              example: "true",
            },
          },
        },
        // Authentication schemas
        LoginRequest: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: {
              type: "string",
              format: "email",
              description: "User's email address",
              example: "john@example.com",
            },
            password: {
              type: "string",
              minLength: 6,
              description:
                "User's password (must contain uppercase, lowercase, and number)",
              example: "Password123",
            },
          },
        },
        RegisterRequest: {
          type: "object",
          required: ["name", "email", "password", "age"],
          properties: {
            name: {
              type: "string",
              description: "User's full name",
              example: "John Doe",
            },
            email: {
              type: "string",
              format: "email",
              description: "User's email address (must be unique)",
              example: "john@example.com",
            },
            password: {
              type: "string",
              minLength: 6,
              description:
                "User's password (must contain uppercase, lowercase, and number)",
              example: "Password123",
            },
            age: {
              type: "integer",
              minimum: 0,
              maximum: 120,
              description: "User's age",
              example: 30,
            },
            role: {
              type: "string",
              enum: ["user", "admin", "moderator"],
              default: "user",
              description: "User's role in the system",
              example: "user",
            },
          },
        },
        AuthResponse: {
          type: "object",
          properties: {
            message: {
              type: "string",
              description: "Response message",
              example: "Login successful",
            },
            user: {
              $ref: "#/components/schemas/User",
            },
            token: {
              type: "string",
              description: "JWT token for authentication",
              example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
            },
          },
        },
        ProfileUpdateRequest: {
          type: "object",
          properties: {
            name: {
              type: "string",
              description: "User's full name",
              example: "John Updated Doe",
            },
            age: {
              type: "integer",
              minimum: 0,
              maximum: 120,
              description: "User's age",
              example: 31,
            },
          },
        },
        RoleUpdateRequest: {
          type: "object",
          required: ["role"],
          properties: {
            role: {
              type: "string",
              enum: ["user", "admin", "moderator"],
              description: "New role for the user",
              example: "moderator",
            },
          },
        },
        PaginatedUsersResponse: {
          type: "object",
          properties: {
            data: {
              type: "array",
              items: {
                $ref: "#/components/schemas/User",
              },
              description: "Array of users",
            },
            pagination: {
              type: "object",
              properties: {
                currentPage: {
                  type: "integer",
                  example: 1,
                },
                totalPages: {
                  type: "integer",
                  example: 5,
                },
                totalItems: {
                  type: "integer",
                  example: 50,
                },
                itemsPerPage: {
                  type: "integer",
                  example: 10,
                },
                hasNextPage: {
                  type: "boolean",
                  example: true,
                },
                hasPrevPage: {
                  type: "boolean",
                  example: false,
                },
                nextPage: {
                  type: "integer",
                  nullable: true,
                  example: 2,
                },
                prevPage: {
                  type: "integer",
                  nullable: true,
                  example: null,
                },
              },
            },
          },
        },
      },
    },
  },
  apis: ["./src/routes/*.ts", "./src/controllers/*.ts"], // Path to the API docs
};

export const specs = swaggerJsdoc(options);
