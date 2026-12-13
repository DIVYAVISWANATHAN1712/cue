import { randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";

// bcrypt work factor. 12 is a widely used minimum for new systems and costs
// roughly a quarter of a second per hash on a typical development machine.
// Raise it as hardware improves; existing hashes keep working.
const BCRYPT_COST = 12;

// A real hash with the same cost, created once at startup. Unknown emails are
// compared against it so a login for a missing account takes about as long as
// one for an existing account.
const dummyHash = bcrypt.hash(randomBytes(16).toString("hex"), BCRYPT_COST);

// A failure here is reported when the hash is first awaited, so it is not an
// unhandled rejection at startup
dummyHash.catch(() => {});

// The only user data that ever leaves the service
export const toPublicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  createdAt: user.createdAt,
});

const emailTaken = () =>
  new AppError(
    "An account with this email already exists.",
    409,
    "EMAIL_ALREADY_REGISTERED"
  );

// Input has already been validated and normalized. Database and other
// unexpected errors are deliberately not caught here, so they reach the
// centralized error handler and become safe 500 responses.
export const registerUser = async ({ name, email, password }) => {
  // Skips hashing for an email that is clearly taken. Concurrent
  // registrations can still pass this check, so the unique index decides.
  if (await User.exists({ email })) {
    throw emailTaken();
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

  try {
    const user = await User.create({ name, email, passwordHash });

    return toPublicUser(user);
  } catch (error) {
    // Duplicate key on the unique email index (a concurrent registration)
    if (error?.code === 11000) {
      throw emailTaken();
    }

    throw error;
  }
};

// An unknown email and a wrong password produce the same error. Database
// failures are not caught, so they are never reported as bad credentials.
export const authenticateUser = async ({ email, password }) => {
  const user = await User.findOne({ email }).select("+passwordHash");

  const hash = user ? user.passwordHash : await dummyHash;
  const matches = await bcrypt.compare(password, hash);

  if (!user || !matches) {
    throw new AppError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
  }

  return toPublicUser(user);
};
