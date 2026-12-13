// True for integer status codes in the HTTP error range (400-599)
export const isHttpErrorStatus = (status) =>
  Number.isInteger(status) && status >= 400 && status <= 599;

class AppError extends Error {
  constructor(
    message = "An unexpected error occurred.",
    statusCode = 500,
    code
  ) {
    super(message);

    this.name = "AppError";

    // Invalid statuses fall back to 500 so res.status() can never throw
    this.statusCode = isHttpErrorStatus(statusCode) ? statusCode : 500;

    // Keep an explicit code, otherwise derive one from the final status
    this.code =
      code ||
      (this.statusCode < 500 ? "BAD_REQUEST" : "INTERNAL_SERVER_ERROR");

    Error.captureStackTrace(this, this.constructor);
  }
}

export default AppError;
