import mongoose from "mongoose";
import env from "./env.js";
import User from "../models/User.js";
import Application from "../models/Application.js";

const SERVER_SELECTION_TIMEOUT_MS = 10_000;

// Models whose indexes must exist before the API accepts requests
const MODELS = [User, Application];

let errorListenerRegistered = false;

// Fixed explanations for the failures operators usually meet. Raw driver
// errors can contain hosts, usernames or connection details, so they are
// never logged.
const getConnectionFailureReason = (error) => {
  if (error?.name === "MongoParseError") {
    return "the connection string is invalid";
  }

  if (error?.name === "MongoServerError" && [18, 8000].includes(error.code)) {
    return "authentication failed";
  }

  if (error?.name === "MongooseServerSelectionError") {
    return "no database server could be reached";
  }

  return "an unexpected error occurred";
};

const getIndexFailureReason = (error) => {
  switch (error?.code) {
    case 11000:
      return "existing data violates a unique index";
    case 13:
      return "the database user may not create indexes";
    case 85:
    case 86:
      return "an index with the same name or keys already exists with different options";
    default:
      return "an unexpected error occurred";
  }
};

export const connectDatabase = async () => {
  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS,
    });
  } catch (error) {
    console.error(
      `MongoDB connection failed: ${getConnectionFailureReason(error)}.`
    );

    // A fresh error without a cause, so nothing from the driver can leak
    throw new Error("Database connection failed.");
  }

  // Report later connection errors without printing driver details
  if (!errorListenerRegistered) {
    mongoose.connection.on("error", () => {
      console.error("MongoDB connection error.");
    });
    errorListenerRegistered = true;
  }

  console.log("MongoDB connected.");
};

// Builds the declared indexes, including the unique email index, so they
// exist before the server accepts registrations
export const initializeModels = async () => {
  try {
    await Promise.all(MODELS.map((model) => model.createIndexes()));
  } catch (error) {
    console.error(
      `MongoDB index initialization failed: ${getIndexFailureReason(error)}.`
    );

    throw new Error("Database initialization failed.");
  }

  console.log("MongoDB indexes ready.");
};

export const disconnectDatabase = async () => {
  if (mongoose.connection.readyState === 0) {
    return;
  }

  await mongoose.disconnect();
};
