import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import AppError from "../utils/AppError.js";

// Limits for the authentication endpoints. Counters live in this process's
// memory: they reset on restart and are not shared between processes. Express
// "trust proxy" is deliberately not enabled, so X-Forwarded-For is never
// trusted. Behind a reverse proxy, set it to the exact number of trusted
// proxy hops, otherwise every client appears to share the proxy's address.
const MINUTE_MS = 60 * 1000;

// Answers through the centralized error handler, so the JSON error contract
// is unchanged. Standard RateLimit and Retry-After headers are added by the
// limiter itself.
const handler = (req, res, next) =>
  next(
    new AppError(
      "Too many requests. Please try again later.",
      429,
      "RATE_LIMITED"
    )
  );

const baseOptions = {
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler,
};

// Registration: 10 requests per hour per client address
export const registerLimiter = rateLimit({
  ...baseOptions,
  windowMs: 60 * MINUTE_MS,
  limit: 10,
});

// Login, broad limit: 50 failed attempts per 15 minutes per client address.
// Successful logins are not counted.
export const loginIpLimiter = rateLimit({
  ...baseOptions,
  windowMs: 15 * MINUTE_MS,
  limit: 50,
  skipSuccessfulRequests: true,
});

// Login, per account: 10 failed attempts per 15 minutes per client address
// and email. The address goes through express-rate-limit's ipKeyGenerator,
// which masks IPv6 addresses to a /56 subnet so an attacker cannot dodge the
// limit by rotating addresses inside one network. The email has already been
// validated and normalized by the time this runs.
export const loginAccountKey = (req) => {
  const client = ipKeyGenerator(req.ip ?? "");

  return client + "|" + req.body.email;
};

export const loginAccountLimiter = rateLimit({
  ...baseOptions,
  windowMs: 15 * MINUTE_MS,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: loginAccountKey,
});
