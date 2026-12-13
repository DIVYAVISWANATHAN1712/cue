import env from "../config/env.js";
import { verifySessionToken } from "./tokens.js";

export const SESSION_COOKIE = "cue_session";
export const CSRF_COOKIE = "cue_csrf";

// Shared attributes. The cookies are never readable from JavaScript, are not
// sent on cross-site requests, are only sent to the API path, have no Domain
// (so they are host-only) and require HTTPS in production.
const COOKIE_ATTRIBUTES = Object.freeze({
  httpOnly: true,
  secure: env.isProduction,
  sameSite: "strict",
  path: "/api",
});

// The cookie lifetime matches the JWT lifetime
export const setSessionCookie = (res, token) => {
  res.cookie(SESSION_COOKIE, token, {
    ...COOKIE_ATTRIBUTES,
    maxAge: env.sessionLifetimeSeconds * 1000,
  });
};

export const setCsrfCookie = (res, token, maxAgeSeconds) => {
  res.cookie(CSRF_COOKIE, token, {
    ...COOKIE_ATTRIBUTES,
    maxAge: maxAgeSeconds * 1000,
  });
};

// Clearing must use the same attributes (path, sameSite, secure) that were
// used when the cookie was set, or browsers may keep it
export const clearSessionCookie = (res) => {
  res.clearCookie(SESSION_COOKIE, { ...COOKIE_ATTRIBUTES });
};

export const clearCsrfCookie = (res) => {
  res.clearCookie(CSRF_COOKIE, { ...COOKIE_ATTRIBUTES });
};

export const clearAuthCookies = (res) => {
  clearSessionCookie(res);
  clearCsrfCookie(res);
};

// cookie-parser can turn "j:" prefixed values into objects, so only strings
// are ever trusted
const readCookie = (req, name) => {
  const value = req.cookies?.[name];

  return typeof value === "string" && value.length > 0 ? value : null;
};

export const readSessionCookie = (req) => readCookie(req, SESSION_COOKIE);

export const readCsrfCookie = (req) => readCookie(req, CSRF_COOKIE);

// Returns { userId, sessionId } for a valid session cookie, otherwise null
export const readSession = (req) => {
  const token = readSessionCookie(req);

  return token ? verifySessionToken(token) : null;
};
