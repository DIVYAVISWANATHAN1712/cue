
import dotenv from "dotenv";
import mongoose from "mongoose";

// Test mode never reads .env, so development credentials cannot leak into tests.
// Tests must supply their own variables through the process environment.
if (process.env.NODE_ENV?.trim() !== "test") {
  // quiet keeps dotenv from printing its own status line at startup
  dotenv.config({ quiet: true });
}

const allowedEnvironments = [
  "development",
  "test",
  "production",
];

const MONGODB_URI_PATTERN =
  /^mongodb(?:\+srv)?:\/\/[^/?#]*(?:\/([^?#]*))?(?:\?([^#]*))?$/;
const DATABASE_NAME_PATTERN = /^[A-Za-z0-9_-]{1,63}$/;

// Options that may appear at most once so their effective value is unambiguous
const SECURITY_OPTIONS = [
  "tls",
  "ssl",
  "tlsinsecure",
  "tlsallowinvalidcertificates",
  "tlsallowinvalidhostnames",
  "tlscafile",
  "tlscertificatekeyfile",
  "authmechanism",
  "authsource",
];

const INSECURE_TLS_OPTIONS = [
  "tlsinsecure",
  "tlsallowinvalidcertificates",
  "tlsallowinvalidhostnames",
];

// Returns fixed messages only. The connection string is never echoed.
const validateMongodbUri = (uri, nodeEnv) => {
  const match = MONGODB_URI_PATTERN.exec(uri);

  if (!match) {
    return [
      "MONGODB_URI must be a mongodb:// or mongodb+srv:// connection string.",
    ];
  }

  const [, databaseName = "", query = ""] = match;
  const problems = [];

  if (/[<>]/.test(uri)) {
    problems.push("MONGODB_URI still contains placeholder text.");
  }

  // Syntax, hosts, ports and mongodb+srv rules are checked by the driver's
  // own parser. Parsing does not open a connection.
  try {
    new mongoose.mongo.MongoClient(uri);
  } catch {
    problems.push("MONGODB_URI is not a valid connection string.");
  }

  if (!databaseName) {
    problems.push("MONGODB_URI must include a database name.");
  } else if (!DATABASE_NAME_PATTERN.test(databaseName)) {
    problems.push(
      "MONGODB_URI database name may only use letters, numbers, underscores and hyphens (up to 63 characters)."
    );
  } else if (nodeEnv === "test" && !databaseName.endsWith("_test")) {
    problems.push(
      "MONGODB_URI database name must end with _test when NODE_ENV is test."
    );
  } else if (nodeEnv !== "test" && databaseName.endsWith("_test")) {
    problems.push(
      "MONGODB_URI database name must not end with _test unless NODE_ENV is test."
    );
  }

  const options = new Map();

  for (const [name, value] of new URLSearchParams(query)) {
    const key = name.toLowerCase();

    options.set(key, [...(options.get(key) ?? []), value.toLowerCase()]);
  }

  const isSet = (name, expected) => options.get(name)?.[0] === expected;

  if (SECURITY_OPTIONS.some((name) => (options.get(name)?.length ?? 0) > 1)) {
    problems.push("MONGODB_URI must not repeat security-related options.");
  }

  if (options.has("tls") && options.has("ssl")) {
    problems.push("MONGODB_URI must not set both tls and ssl.");
  }

  if (
    INSECURE_TLS_OPTIONS.some((name) => isSet(name, "true")) ||
    isSet("tls", "false") ||
    isSet("ssl", "false")
  ) {
    problems.push(
      "MONGODB_URI must not disable TLS or certificate validation."
    );
  }

  if (
    nodeEnv === "production" &&
    !uri.startsWith("mongodb+srv://") &&
    !isSet("tls", "true") &&
    !isSet("ssl", "true")
  ) {
    problems.push("MONGODB_URI must enable TLS (tls=true) in production.");
  }

  return problems;
};

const nodeEnv = process.env.NODE_ENV?.trim();
const rawPort = process.env.PORT?.trim();
const clientUrl = process.env.CLIENT_URL?.trim();
const mongodbUri = process.env.MONGODB_URI?.trim();

const errors = [];

if (!allowedEnvironments.includes(nodeEnv)) {
  errors.push(
    "NODE_ENV must be development, test, or production."
  );
}

const port = Number(rawPort);

if (
  !rawPort ||
  !/^\d+$/.test(rawPort) ||
  !Number.isInteger(port) ||
  port < 1 ||
  port > 65535
) {
  errors.push("PORT must be an integer between 1 and 65535.");
}

if (!clientUrl) {
  errors.push("CLIENT_URL is required.");
} else {
  try {
    const parsedUrl = new URL(clientUrl);

    if (
      !["http:", "https:"].includes(parsedUrl.protocol) ||
      parsedUrl.origin !== clientUrl
    ) {
      errors.push(
        "CLIENT_URL must be a valid HTTP or HTTPS origin."
      );
    }

    if (
      nodeEnv === "production" &&
      parsedUrl.protocol !== "https:"
    ) {
      errors.push("CLIENT_URL must use HTTPS in production.");
    }
  } catch {
    errors.push("CLIENT_URL must be a valid URL.");
  }
}

if (!mongodbUri) {
  errors.push("MONGODB_URI is required.");
} else {
  errors.push(...validateMongodbUri(mongodbUri, nodeEnv));
}

if (errors.length > 0) {
  throw new Error(
    `Invalid environment configuration:\n- ${errors.join("\n- ")}`
  );
}

const env = {
  nodeEnv,
  port,
  clientUrl,
  isProduction: nodeEnv === "production",
  isDevelopment: nodeEnv === "development",
  isTest: nodeEnv === "test",
};

// Not enumerable, so logging or serializing env can never print the secret
Object.defineProperty(env, "mongodbUri", { value: mongodbUri });

export default Object.freeze(env);
