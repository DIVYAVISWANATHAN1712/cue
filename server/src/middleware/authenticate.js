import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import { readSession } from "../utils/cookies.js";
import { toPublicUser } from "../services/authService.js";

// One error for every kind of failure, so a client learns nothing about why
const unauthenticated = () =>
  new AppError("Authentication is required.", 401, "UNAUTHENTICATED");

// Requires a valid session whose user still exists, then exposes only the
// identity the rest of the API needs. A database failure is not caught: it
// reaches the centralized error handler as a 500 and is never reported as 401.
const authenticate = async (req, res, next) => {
  const session = readSession(req);

  if (!session) {
    return next(unauthenticated());
  }

  const user = await User.findById(session.userId).select("name email createdAt");

  if (!user) {
    return next(unauthenticated());
  }

  req.auth = {
    userId: user.id,
    sessionId: session.sessionId,
    user: toPublicUser(user),
  };

  return next();
};

export default authenticate;
