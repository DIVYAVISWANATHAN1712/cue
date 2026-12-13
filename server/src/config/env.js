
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

// Fixed session lifetime: 24 hours. It is intentionally not configurable.
const SESSION_LIFETIME_SECONDS = 24 * 60 * 60;

const SECRET_MIN_BYTES = 32;
const SECRET_MAX_CHARS = 512;
const HEX_PATTERN = /^[0-9a-fA-F]+$/;
const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/;
const PLACEHOLDER_PATTERN = /change|replace|placeholder|example|secret|password|generate/i;

// Decodes a secret written as strict hex or canonical unpadded base64url.
// Returns null for any other or malformed encoding. A value made only of hex
// characters is always read as hex.
const decodeSecret = (value) => {
  if (value.length > SECRET_MAX_CHARS) {
    return null;
  }

  if (HEX_PATTERN.test(value)) {
    return value.length % 2 === 0 ? Buffer.from(value, "hex") : null;
  }

  if (BASE64URL_PATTERN.test(value)) {
    const bytes = Buffer.from(value, "base64url");

    // Canonical form only: re-encoding must reproduce the exact text
    return bytes.toString("base64url") === value ? bytes : null;
  }

  return null;
};

const isRepeatingPattern = (bytes) => {
  for (let period = 1; period <= bytes.length / 2; period += 1) {
    if (bytes.length % period !== 0) {
      continue;
    }

    let repeats = true;

    for (let index = period; index < bytes.length; index += 1) {
      if (bytes[index] !== bytes[index - period]) {
        repeats = false;
        break;
      }
    }

    if (repeats) {
      return true;
    }
  }

  return false;
};

// Checks the decoded bytes, not the text. These checks catch short, malformed,
// placeholder and obviously patterned values. They cannot prove that a value
// is cryptographically random, so secrets must be created with the generation
// command documented in docs/AUTHENTICATION.md. Messages never echo the value.
const validateSecret = (name, value) => {
  if (!value) {
    return { bytes: null, problems: [`${name} is required.`] };
  }

  const bytes = decodeSecret(value);

  if (!bytes) {
    return {
      bytes: null,
      problems: [`${name} must be written as hex or unpadded base64url.`],
    };
  }

  const problems = [];

  if (bytes.length < SECRET_MIN_BYTES) {
    problems.push(`${name} must decode to at least ${SECRET_MIN_BYTES} bytes.`);
  }

  if (
    PLACEHOLDER_PATTERN.test(value) ||
    new Set(bytes).size < 16 ||
    isRepeatingPattern(bytes)
  ) {
    problems.push(
      `${name} must be a generated random value, not a placeholder or a pattern.`
    );
  }

  return { bytes, problems };
};

const nodeEnv = process.env.NODE_ENV?.trim();
const rawPort = process.env.PORT?.trim();
const clientUrl = process.env.CLIENT_URL?.trim();
const mongodbUri = process.env.MONGODB_URI?.trim();
const jwtSecret = process.env.JWT_SECRET?.trim();
const csrfSecret = process.env.CSRF_SECRET?.trim();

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

const jwtCheck = validateSecret("JWT_SECRET", jwtSecret);
const csrfCheck = validateSecret("CSRF_SECRET", csrfSecret);

errors.push(...jwtCheck.problems, ...csrfCheck.problems);

// The two secrets must be independent. Compare the decoded bytes, so the same
// bytes written in hex and in base64url, or one secret extended with extra
// bytes, are still rejected.
if (
  jwtCheck.bytes &&
  csrfCheck.bytes &&
  jwtCheck.bytes.length >= SECRET_MIN_BYTES &&
  csrfCheck.bytes.length >= SECRET_MIN_BYTES &&
  jwtCheck.bytes
    .subarray(0, SECRET_MIN_BYTES)
    .equals(csrfCheck.bytes.subarray(0, SECRET_MIN_BYTES))
) {
  errors.push("JWT_SECRET and CSRF_SECRET must be different.");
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
  sessionLifetimeSeconds: SESSION_LIFETIME_SECONDS,
};

// Not enumerable, so logging or serializing env can never print a secret
Object.defineProperty(env, "mongodbUri", { value: mongodbUri });
Object.defineProperty(env, "jwtSecret", { value: jwtSecret });
Object.defineProperty(env, "csrfSecret", { value: csrfSecret });

export default Object.freeze(env);
