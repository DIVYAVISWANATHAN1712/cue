import env from "../config/env.js";
import { authenticateUser, registerUser } from "../services/authService.js";
import {
  clearAuthCookies,
  clearSessionCookie,
  readCsrfCookie,
  readSession,
  readSessionCookie,
  setCsrfCookie,
  setSessionCookie,
} from "../utils/cookies.js";
import {
  PRE_AUTH_CSRF_LIFETIME_SECONDS,
  createCsrfToken,
  signSessionToken,
  verifyCsrfToken,
} from "../utils/tokens.js";

// Starts a session: sets the session cookie and rotates the CSRF context to a
// token bound to the new session. Returns that token for the response body,
// because the CSRF cookie is HTTP-only and cannot be read by the frontend.
const startSession = (res, user) => {
  const { token, sessionId } = signSessionToken(user.id);
  const csrfToken = createCsrfToken(sessionId);

  setSessionCookie(res, token);
  setCsrfCookie(res, csrfToken, env.sessionLifetimeSeconds);

  return csrfToken;
};

// Issues the CSRF token the frontend must send in X-CSRF-Token.
//  - With a valid session the token is bound to it.
//  - With no session, or an expired, malformed or tampered session cookie, the
//    token is a pre-authentication one and the bad session cookie is cleared,
//    so the browser can always recover and sign in again.
//  - A still-valid token from the cookie is reused, so several tabs do not
//    invalidate each other's token.
export const getCsrfToken = (req, res) => {
  const session = readSession(req);

  if (!session && readSessionCookie(req)) {
    clearSessionCookie(res);
  }

  const existing = readCsrfCookie(req);

  if (
    existing &&
    verifyCsrfToken(existing, { sessionId: session?.sessionId })
  ) {
    return res.status(200).json({ success: true, data: { csrfToken: existing } });
  }

  const csrfToken = createCsrfToken(session?.sessionId);

  setCsrfCookie(
    res,
    csrfToken,
    session ? env.sessionLifetimeSeconds : PRE_AUTH_CSRF_LIFETIME_SECONDS
  );

  return res.status(200).json({ success: true, data: { csrfToken } });
};

export const register = async (req, res) => {
  const user = await registerUser(req.body);
  const csrfToken = startSession(res, user);

  res.status(201).json({ success: true, data: { user, csrfToken } });
};

export const login = async (req, res) => {
  const user = await authenticateUser(req.body);
  const csrfToken = startSession(res, user);

  res.status(200).json({ success: true, data: { user, csrfToken } });
};

// Clears the browser's cookies. The JWT is stateless, so a copy of it taken
// earlier stays valid until it expires. Nothing is revoked on the server.
export const logout = (req, res) => {
  clearAuthCookies(res);

  res.status(200).json({ success: true, data: {} });
};

export const me = (req, res) => {
  res.status(200).json({ success: true, data: { user: req.auth.user } });
};
