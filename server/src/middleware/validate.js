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

// Validates and normalizes req.body with a Zod schema. Invalid input becomes
// a 400 through the centralized error handler.
const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    return next(new AppError(buildMessage(result.error), 400, "VALIDATION_ERROR"));
  }

  req.body = result.data;

  return next();
};

export default validate;
