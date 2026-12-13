import env from "../config/env.js";
import AppError from "../utils/AppError.js";
import { readCsrfCookie, readSession } from "../utils/cookies.js";
import { safeEqual, verifyCsrfToken } from "../utils/tokens.js";

// Methods that must not change state. Everything else is protected, so any
// future POST, PUT, PATCH or DELETE route is covered by default.
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

const originError = () =>
  new AppError("The request origin is not allowed.", 403, "CSRF_ORIGIN_INVALID");

const tokenError = () =>
  new AppError(
    "The CSRF token is missing or invalid.",
    403,
    "CSRF_TOKEN_INVALID"
  );

// The request must come from the configured client origin.
//  - Origin is used when present. "null" and every other value are rejected.
//  - Referer is only a fallback for browsers that sent no Origin.
//  - A request with neither header is rejected. Browsers always send Origin on
//    cross-origin and same-origin POSTs, so only non-browser clients (curl,
//    scripts) are affected and they must send an Origin header.
const hasAllowedOrigin = (req) => {
  const origin = req.get("origin");

  if (origin !== undefined) {
    return origin === env.clientUrl;
  }

  const referer = req.get("referer");

  if (referer === undefined) {
    return false;
  }

  try {
    return new URL(referer).origin === env.clientUrl;
  } catch {
    return false;
  }
};

// Signed double-submit CSRF protection. The X-CSRF-Token header must equal the
// cue_csrf cookie and be a correctly signed, unexpired token bound to the
// current session. An expired or invalid session counts as "no session", so
// the token must then be a pre-authentication one (see GET /api/auth/csrf).
export const csrfProtection = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  if (!hasAllowedOrigin(req)) {
    return next(originError());
  }

  const header = req.get("x-csrf-token");
  const cookie = readCsrfCookie(req);
  const session = readSession(req);

  const isValid =
    typeof header === "string" &&
    cookie !== null &&
    safeEqual(header, cookie) &&
    verifyCsrfToken(header, { sessionId: session?.sessionId });

  return isValid ? next() : next(tokenError());
};
