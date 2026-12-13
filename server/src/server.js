
import env from "./config/env.js";
import app from "./app.js";

// Error codes that may be printed when the server fails to start
const STARTUP_ERROR_CODES = new Set([
  "EACCES",
  "EADDRNOTAVAIL",
  "EINVAL",
  "EMFILE",
  "ERR_SOCKET_BAD_PORT",
]);

const server = app.listen(env.port);

// Report success only once the server is actually listening
server.once("listening", () => {
  console.log(`Cue API running on http://localhost:${env.port}`);
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(`Port ${env.port} is already in use.`);
  } else {
    // Print an allowlisted code only, never the raw error message
    const code = STARTUP_ERROR_CODES.has(error.code) ? error.code : "UNKNOWN";

    console.error(`Unable to start the Cue API (error code: ${code}).`);
  }

  process.exit(1);
});
