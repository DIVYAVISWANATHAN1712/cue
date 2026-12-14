import { randomBytes } from "node:crypto";

export const target = "mongodb://127.0.0.1:27017/cue_test";
export const origin = "http://localhost:5173";

// Loaded by Jest before any application modules, so dotenv stays disabled.
Object.assign(process.env, {
  NODE_ENV: "test", PORT: "5000", CLIENT_URL: origin, MONGODB_URI: target,
  JWT_SECRET: randomBytes(32).toString("hex"),
  CSRF_SECRET: randomBytes(32).toString("hex"),
});
