
import env from "./config/env.js";
import app from "./app.js";
import {
  connectDatabase,
  disconnectDatabase,
  initializeModels,
} from "./config/database.js";

// Error codes that may be printed when the server fails to start
const STARTUP_ERROR_CODES = new Set([
  "EACCES",
  "EADDRNOTAVAIL",
  "EINVAL",
  "EMFILE",
  "ERR_SOCKET_BAD_PORT",
]);

// Upper bound for cleanup before the process is forced to exit
const SHUTDOWN_TIMEOUT_MS = 10_000;

let server;
let isShuttingDown = false;

// Forces exit code 1 if cleanup has not finished in time. The timer is not
// unreferenced, so an unfinished cleanup can never end as a silent exit 0.
// Every other path calls process.exit itself.
const startForceExitTimer = () =>
  setTimeout(() => {
    console.error("Shutdown timed out. Forcing exit.");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);

// Resolves once the server is actually listening. app.listen is called
// without a callback because Express 5 also invokes that callback when
// listening fails.
const listen = () =>
  new Promise((resolve, reject) => {
    const httpServer = env.isProduction
      ? app.listen(env.port, "0.0.0.0")
      : app.listen(env.port);

    httpServer.once("error", reject);
    httpServer.once("listening", () => {
      httpServer.off("error", reject);
      resolve(httpServer);
    });
  });

const closeHttpServer = () =>
  new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });

// Reports a fixed message, releases the database and exits with code 1
const abortStartup = async (message) => {
  console.error(message);
  startForceExitTimer();

  try {
    await disconnectDatabase();
  } catch {
    // The process is exiting anyway and the error is not safe to print
  }

  process.exit(1);
};

const shutdown = async (signal) => {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  console.log(`${signal} received. Shutting down.`);
  startForceExitTimer();

  try {
    await closeHttpServer();
    await disconnectDatabase();
  } catch {
    console.error("Shutdown failed.");
    process.exit(1);
  }

  process.exit(0);
};

const start = async () => {
  await connectDatabase();

  try {
    await initializeModels();
  } catch {
    await abortStartup("Unable to start the Cue API.");
  }

  try {
    server = await listen();
  } catch (error) {
    // Print an allowlisted code only, never the raw error message
    const code = STARTUP_ERROR_CODES.has(error?.code) ? error.code : "UNKNOWN";

    await abortStartup(
      error?.code === "EADDRINUSE"
        ? `Port ${env.port} is already in use.`
        : `Unable to start the Cue API (error code: ${code}).`
    );
  }

  console.log(`Cue API running on http://localhost:${env.port}`);

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
};

start().catch(() => {
  console.error("Unable to start the Cue API.");
  process.exit(1);
});
