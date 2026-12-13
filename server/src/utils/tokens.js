import {
  createHmac,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import jwt from "jsonwebtoken";
import env from "../config/env.js";

// ---------------------------------------------------------------------------
// Session tokens (JWT)
// ---------------------------------------------------------------------------

const JWT_ALGORITHM = "HS256";
const JWT_ISSUER = "cue-api";
const JWT_AUDIENCE = "cue-web";

const OBJECT_ID_PATTERN = /^[0-9a-f]{24}$/;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// Creates a session token. The payload holds only the standard claims: the
// user id (sub), a unique session id (jti), issue and expiry times, the issuer
// and the audience. Nothing personal is stored in it.
export const signSessionToken = (userId) => {
  const sessionId = randomUUID();

  const token = jwt.sign({}, env.jwtSecret, {
    algorithm: JWT_ALGORITHM,
    subject: String(userId),
    jwtid: sessionId,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    expiresIn: env.sessionLifetimeSeconds,
  });

  return { token, sessionId };
};

// Returns { userId, sessionId } for a valid token and null for anything else.
// The reason is never reported, so callers cannot leak it.
export const verifySessionToken = (token) => {
  if (typeof token !== "string" || token.length === 0 || token.length > 2048) {
    return null;
  }

  let payload;

  try {
    // Only HS256 is accepted, so "none" and other algorithms are rejected
    payload = jwt.verify(token, env.jwtSecret, {
      algorithms: [JWT_ALGORITHM],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
  } catch {
    return null;
  }

  if (typeof payload !== "object" || payload === null) {
    return null;
  }

  const { sub, jti, iat, exp } = payload;

  if (typeof sub !== "string" || !OBJECT_ID_PATTERN.test(sub)) {
    return null;
  }

  if (typeof jti !== "string" || !UUID_PATTERN.test(jti)) {
    return null;
  }

  // Tokens always live exactly as long as the fixed session lifetime
  if (
    !Number.isInteger(iat) ||
    !Number.isInteger(exp) ||
    exp - iat !== env.sessionLifetimeSeconds
  ) {
    return null;
  }

  return { userId: sub, sessionId: jti };
};

// ---------------------------------------------------------------------------
// CSRF tokens: signed double-submit (OWASP) bound to a session
//
// token = context.issuedAt.nonce.mac
//   context  S<jwt jti> for an authenticated session, or
//            P<random id> for a signed pre-authentication context
//   issuedAt Unix seconds, so tokens expire
//   nonce    32 random bytes
//   mac      HMAC-SHA256(CSRF_SECRET, length-prefixed context, issuedAt, nonce)
//
// The same token is stored in an HTTP-only cookie and sent in the
// X-CSRF-Token header. A forged cross-site request can do neither.
// ---------------------------------------------------------------------------

const NONCE_BYTES = 32;
const PRE_AUTH_ID_BYTES = 16;
const MAX_TOKEN_LENGTH = 512;
const CLOCK_SKEW_SECONDS = 60;

export const PRE_AUTH_CSRF_LIFETIME_SECONDS = 60 * 60;

const PRE_AUTH_CONTEXT_PATTERN = /^P[A-Za-z0-9_-]{22}$/;
const NONCE_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const ISSUED_AT_PATTERN = /^\d{1,12}$/;

// Length prefixes remove any ambiguity about where one field ends
const macFor = (context, issuedAt, nonce) =>
  createHmac("sha256", env.csrfSecret)
    .update(
      `${context.length}!${context}!${issuedAt.length}!${issuedAt}!${nonce.length}!${nonce}`
    )
    .digest("base64url");

// Constant-time comparison. Different lengths are rejected first because
// timingSafeEqual requires equal lengths.
export const safeEqual = (a, b) => {
  if (typeof a !== "string" || typeof b !== "string") {
    return false;
  }

  const left = Buffer.from(a);
  const right = Buffer.from(b);

  return left.length === right.length && timingSafeEqual(left, right);
};

// Pass a session id for an authenticated session, or nothing for a
// pre-authentication context. "now" is a parameter so expiry can be tested.
export const createCsrfToken = (sessionId, now = Date.now()) => {
  const context = sessionId
    ? `S${sessionId}`
    : `P${randomBytes(PRE_AUTH_ID_BYTES).toString("base64url")}`;
  const issuedAt = String(Math.floor(now / 1000));
  const nonce = randomBytes(NONCE_BYTES).toString("base64url");

  return [context, issuedAt, nonce, macFor(context, issuedAt, nonce)].join(".");
};

// Returns true only for a well-formed, correctly signed, unexpired token whose
// context matches: the given session id, or a pre-authentication context when
// no session id is given. A token for one kind of context never passes as the
// other.
export const verifyCsrfToken = (token, { sessionId, now = Date.now() } = {}) => {
  if (typeof token !== "string" || token.length > MAX_TOKEN_LENGTH) {
    return false;
  }

  const parts = token.split(".");

  if (parts.length !== 4) {
    return false;
  }

  const [context, issuedAt, nonce, mac] = parts;

  if (sessionId) {
    if (context !== `S${sessionId}`) {
      return false;
    }
  } else if (!PRE_AUTH_CONTEXT_PATTERN.test(context)) {
    return false;
  }

  if (!ISSUED_AT_PATTERN.test(issuedAt) || !NONCE_PATTERN.test(nonce)) {
    return false;
  }

  const maxAge = sessionId
    ? env.sessionLifetimeSeconds
    : PRE_AUTH_CSRF_LIFETIME_SECONDS;
  const age = Math.floor(now / 1000) - Number(issuedAt);

  if (age < -CLOCK_SKEW_SECONDS || age > maxAge) {
    return false;
  }

  return safeEqual(mac, macFor(context, issuedAt, nonce));
};
