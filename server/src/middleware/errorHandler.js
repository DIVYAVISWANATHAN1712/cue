
import { types } from "node:util";
import AppError, { isHttpErrorStatus } from "../utils/AppError.js";

const GENERIC_MESSAGE = "An unexpected error occurred.";
const CLIENT_ERROR_MESSAGE = "The request could not be processed.";

// Format guard for developer-supplied 4xx codes
const PUBLIC_CODE_PATTERN = /^[A-Z][A-Z0-9_]{0,63}$/;

// Error classes that may be named in server logs. Add new classes here as
// they are introduced, for example database or validation errors.
const KNOWN_ERROR_TYPES = new Set([
  "AppError",
  "Error",
  "TypeError",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "URIError",
  "EvalError",
]);

// Error codes that may be recorded in server logs. Any other code is
// recorded as UNLISTED so free text can never reach the logs. Add new
// application codes here as they are introduced.
const LOGGABLE_CODES = new Set([
  "INTERNAL_SERVER_ERROR",
  "BAD_REQUEST",
  "NOT_FOUND",
  "ECONNREFUSED",
  "ECONNRESET",
  "ETIMEDOUT",
  "ENOTFOUND",
]);

// Route pattern registered by the developer, such as "/api/health".
// It never contains request data, so the raw path is never logged.
const getRouteId = (req) =>
  typeof req.route?.path === "string" ? req.route.path : "UNKNOWN_ROUTE";

// Classify the failure without reading its message or stack
const getErrorType = (err) => {
  if (!types.isNativeError(err)) {
    return `NonError:${typeof err}`;
  }

  return KNOWN_ERROR_TYPES.has(err.name) ? err.name : "OtherError";
};

const getLoggedCode = (code) => {
  if (code === undefined) {
    return undefined;
  }

  return LOGGABLE_CODES.has(code) ? code : "UNLISTED";
};

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  // Thrown strings, numbers and other primitives carry no usable metadata
  const details = typeof err === "object" && err !== null ? err : {};

  let statusCode = 500;
  let code = "INTERNAL_SERVER_ERROR";
  let message = GENERIC_MESSAGE;

  // Handle intentionally generated application errors
  if (err instanceof AppError) {
    // Validate again because properties can change after construction
    if (isHttpErrorStatus(err.statusCode)) {
      statusCode = err.statusCode;
    }

    // Only developer-supplied 4xx details are public. Every 5xx response
    // stays generic because its code or message may wrap upstream failures.
    if (statusCode < 500) {
      code =
        typeof err.code === "string" && PUBLIC_CODE_PATTERN.test(err.code)
          ? err.code
          : "BAD_REQUEST";
      message =
        typeof err.message === "string" && err.message
          ? err.message
          : CLIENT_ERROR_MESSAGE;
    }
  }

  // Handle malformed JSON request bodies
  else if (details.type === "entity.parse.failed") {
    statusCode = 400;
    code = "INVALID_JSON";
    message = "The request contains invalid JSON.";
  }

  // Handle requests exceeding the configured body limit
  else if (details.type === "entity.too.large") {
    statusCode = 413;
    code = "PAYLOAD_TOO_LARGE";
    message = "The request body exceeds the allowed size.";
  }

  // Handle unsupported request encoding or charset
  else if (
    details.type === "encoding.unsupported" ||
    details.type === "charset.unsupported"
  ) {
    statusCode = 415;
    code = "UNSUPPORTED_MEDIA_TYPE";
    message = "The request encoding is not supported.";
  }

  // Handle other client-side request errors safely
  else if (
    Number.isInteger(details.status) &&
    details.status >= 400 &&
    details.status < 500
  ) {
    statusCode = details.status;
    code = "BAD_REQUEST";
    message = CLIENT_ERROR_MESSAGE;
  }

  // Log unexpected server errors using controlled metadata only. Raw
  // messages, stacks, thrown values and request data are never logged.
  if (statusCode >= 500) {
    console.error("Unexpected API error:", {
      method: req.method,
      route: getRouteId(req),
      status: statusCode,
      errorType: getErrorType(err),
      errorCode: getLoggedCode(details.code),
    });
  }

  return res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
    },
  });
};

export default errorHandler;
