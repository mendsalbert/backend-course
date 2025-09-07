import { Router, Request, Response } from "express";

const router = Router();

/**
 * @swagger
 * /api/v1/health:
 *   get:
 *     summary: Basic health check
 *     description: Returns a simple health status of the API
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: API is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: API is healthy
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                 uptime:
 *                   type: number
 *                 environment:
 *                   type: string
 */
// GET /api/v1/health
router.get("/", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "API is healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env["NODE_ENV"] || "development",
  });
});

/**
 * @swagger
 * /api/v1/health/status:
 *   get:
 *     summary: Detailed health status
 *     description: Returns detailed health information including memory usage and uptime
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Detailed health check passed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Health check passed
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                 checks:
 *                   type: object
 *                   properties:
 *                     uptime:
 *                       type: number
 *                     memory:
 *                       type: object
 *                     environment:
 *                       type: string
 */
// GET /api/v1/health/status
router.get("/status", (_req: Request, res: Response) => {
  const healthCheck = {
    success: true,
    message: "Health check passed",
    timestamp: new Date().toISOString(),
    checks: {
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      environment: process.env["NODE_ENV"] || "development",
    },
  };

  res.status(200).json(healthCheck);
});

export { router as healthRoutes };
