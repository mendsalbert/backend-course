import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";
import { errorHandler } from "./middleware/errorHandler";
import { notFoundHandler } from "./middleware/notFoundHandler";
import { userRoutes } from "./routes/userRoutes";
import { healthRoutes } from "./routes/healthRoutes";
import { authRoutes } from "./routes/authRoutes";
import { fileRoutes } from "./routes/fileRoutes";
import { generalLimiter, authLimiter } from "./middleware/rateLimit";
import swaggerUi from "swagger-ui-express";
import { specs } from "./config/swagger";
import { connectDB } from "./config/database";

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env["PORT"] || 3000;

// Apply general rate limiting
app.use(generalLimiter);

// Middleware
app.use(helmet()); // Security headers
app.use(
  cors({
    origin: process.env["CORS_ORIGIN"] || "http://localhost:3000",
    credentials: true,
  })
);
app.use(morgan("combined")); // Logging
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Swagger Documentation
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(specs, {
    customCss: ".swagger-ui .topbar { display: none }",
    customSiteTitle: "Node.js Backend Course API",
  })
);

// Apply specific rate limiting to authentication routes
app.use("/api/v1/auth", authLimiter);

// Routes
app.use("/api/v1/health", healthRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/files", fileRoutes);

// Error handling middleware
app.use(notFoundHandler);
app.use(errorHandler);

// Start server
app.listen(PORT, async () => {
  try {
    await connectDB();
  } catch (error) {
    // MongoDB connection failed - continue without it for development
  }
});

export default app;
