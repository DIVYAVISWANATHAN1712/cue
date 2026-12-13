
import express from "express";
import cors from "cors";
import helmet from "helmet";
import env from "./config/env.js";


import notFound from "./middleware/notFound.js";
import errorHandler from "./middleware/errorHandler.js";

const app = express();

// Disable unnecessary framework identification
app.disable("x-powered-by");

// Configure security-related HTTP headers
app.use(helmet());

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

// Parse JSON requests with a reasonable size limit
app.use(express.json({ limit: "100kb" }));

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

// Handle unknown routes
app.use(notFound);

// Centralized error handler must remain last
app.use(errorHandler);

export default app;
