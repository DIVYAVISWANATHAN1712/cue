import { z } from "zod";
import { EMAIL_PATTERN } from "../models/User.js";

const MIN_NEW_PASSWORD_CHARACTERS = 12;

// bcrypt only uses the first 72 bytes of a password. Longer passwords are
// rejected instead of being silently truncated.
const MAX_PASSWORD_BYTES = 72;

// Counts characters, not UTF-16 code units, so an emoji counts as one
const characterCount = (value) => Array.from(value).length;

const byteLength = (value) => Buffer.byteLength(value, "utf8");

// A missing field and a field of the wrong type get distinct messages
const text = (label) =>
  z.string({
    error: (issue) =>
      issue.input === undefined ? `${label} is required.` : `${label} must be text.`,
  });

// Same normalization as the User model: trimmed and lowercased
const name = text("Name")
  .trim()
  .min(2, "Name must be at least 2 characters.")
  .max(80, "Name must be at most 80 characters.");

const email = text("Email")
  .trim()
  .toLowerCase()
  .max(254, "Email must be at most 254 characters.")
  .regex(EMAIL_PATTERN, "Email address is invalid.");

// Passwords are never trimmed or altered, and no composition rules are imposed
const passwordRules = (schema) =>
  schema
    .refine(
      (value) => byteLength(value) <= MAX_PASSWORD_BYTES,
      `Password must be at most ${MAX_PASSWORD_BYTES} bytes when encoded as UTF-8.`
    )
    .refine(
      (value) => !value.includes("\u0000"),
      "Password contains an unsupported character."
    );

const newPassword = passwordRules(
  text("Password")
    .refine(
      (value) => characterCount(value) >= MIN_NEW_PASSWORD_CHARACTERS,
      `Password must be at least ${MIN_NEW_PASSWORD_CHARACTERS} characters.`
    )
);

// Login does not enforce the registration minimum, so it never reveals the
// password policy of an existing account
const existingPassword = passwordRules(
  text("Password").min(1, "Password is required.")
);

const bodyError = { error: "Request body must be a JSON object." };

// strictObject rejects any property that is not listed
export const registerSchema = z.strictObject(
  { name, email, password: newPassword },
  bodyError
);

export const loginSchema = z.strictObject(
  { email, password: existingPassword },
  bodyError
);
