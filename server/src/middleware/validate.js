import AppError from "../utils/AppError.js";

const MAX_MESSAGE_LENGTH = 300;

// Builds a public message from our own schema messages. The names of
// unexpected fields come from the client, so they are never echoed.
const buildMessage = (error) => {
  const messages = [];

  for (const issue of error.issues) {
    const text =
      issue.code === "unrecognized_keys"
        ? "Unexpected fields are not allowed."
        : issue.message;

    if (!messages.includes(text)) {
      messages.push(text);
    }
  }

  return messages.join(" ").slice(0, MAX_MESSAGE_LENGTH);
};

// Validates and normalizes request data with a Zod schema. Invalid input becomes
// a 400 through the centralized error handler.
const validate = (schema, source = "body") => (req, res, next) => {
  const result = schema.safeParse(req[source]);

  if (!result.success) {
    return next(new AppError(buildMessage(result.error), 400, "VALIDATION_ERROR"));
  }

  if (source === "body") {
    req.body = result.data;
  } else {
    // Express 5 exposes query through a getter.
    req.validated ??= {};
    req.validated[source] = result.data;
  }

  return next();
};

export default validate;
