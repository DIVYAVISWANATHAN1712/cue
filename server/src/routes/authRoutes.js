import { Router } from "express";
import {
  getCsrfToken,
  login,
  logout,
  me,
  register,
} from "../controllers/authController.js";
import authenticate from "../middleware/authenticate.js";
import {
  loginAccountLimiter,
  loginIpLimiter,
  registerLimiter,
} from "../middleware/rateLimiter.js";
import validate from "../middleware/validate.js";
import { loginSchema, registerSchema } from "../validators/authValidators.js";

// CSRF protection for the state-changing routes below is applied once, for the
// whole /api tree, in app.js
const router = Router();

router.get("/csrf", getCsrfToken);

// Validation runs before the limiters that need the normalized body, and every
// limiter runs before the expensive password hashing in the controller
router.post("/register", validate(registerSchema), registerLimiter, register);

router.post(
  "/login",
  loginIpLimiter,
  validate(loginSchema),
  loginAccountLimiter,
  login
);

router.post("/logout", logout);

router.get("/me", authenticate, me);

export default router;
