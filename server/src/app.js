
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import env from "./config/env.js";


import { csrfProtection } from "./middleware/csrf.js";
import { mountFrontend } from "./middleware/frontend.js";
import notFound from "./middleware/notFound.js";
import errorHandler from "./middleware/errorHandler.js";
import authRoutes from "./routes/authRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";

const app = express();

// Disable unnecessary framework identification
app.disable("x-powered-by");

// Configure security-related HTTP headers
// Only accept the socket address until the deployment proxy chain is verified.
app.set("trust proxy", false);
const productionHeaders = {
  contentSecurityPolicy: {
    directives: {
      scriptSrc: ["'self'"],
      styleSrc: ["'self'"],
      fontSrc: ["'self'"],
      connectSrc: ["'self'"],
      frameAncestors: ["'none'"],
      objectSrc: ["'none'"],
    },
  },
};
app.use(helmet(env.isProduction ? productionHeaders : {}));

// Allow requests from the configured frontend origin
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);

// Prevent API responses from being stored in caches
app.use("/api", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

// Read cookies (the session and CSRF cookies)
app.use(cookieParser());

// Parse JSON requests with a reasonable size limit
app.use(express.json({ limit: "100kb" }));

// CSRF protection for every state-changing request under /api, so routes added
// later are protected by default
app.use("/api", csrfProtection);

// API health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      service: "Cue API",
      status: "healthy",
    },
  });
});

// Authentication endpoints
app.use("/api/auth", authRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/dashboard", dashboardRoutes);

// Keep API misses out of the React router, including in production.
app.use("/api", notFound);
if (env.isProduction) mountFrontend(app);

// Handle unknown routes
app.use(notFound);

// Centralized error handler must remain last
app.use(errorHandler);

export default app;
