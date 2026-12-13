
import "dotenv/config";

const allowedEnvironments = [
  "development",
  "test",
  "production",
];

const nodeEnv = process.env.NODE_ENV?.trim();
const rawPort = process.env.PORT?.trim();
const clientUrl = process.env.CLIENT_URL?.trim();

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

if (errors.length > 0) {
  throw new Error(
    `Invalid environment configuration:\n- ${errors.join("\n- ")}`
  );
}

const env = Object.freeze({
  nodeEnv,
  port,
  clientUrl,
  isProduction: nodeEnv === "production",
  isDevelopment: nodeEnv === "development",
  isTest: nodeEnv === "test",
});

export default env;
