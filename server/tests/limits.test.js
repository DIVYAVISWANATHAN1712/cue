import express from "express";
import request from "supertest";
import errorHandler from "../src/middleware/errorHandler.js";
import { registerLimiter, loginIpLimiter, loginAccountLimiter } from "../src/middleware/rateLimiter.js";

// Real limiter stores, synthetic downstream outcomes. No bcrypt or database.
test.each([
  ["registration", registerLimiter, 10],
  ["login IP", loginIpLimiter, 50],
  ["login account", loginAccountLimiter, 10],
])("%s enforces the configured window despite varying forwarding headers", async (_, limiter, limit) => {
  const app = express();
  app.post("/", express.json(), limiter, (req, res) => res.sendStatus(req.body.success ? 200 : 401));
  app.use(errorHandler);
  const send = (email, success = false) => request(app).post("/").send({ email, success });
  const email = "fixture@example.com";
  if (limiter !== registerLimiter) await send(email, true).expect(200);
  for (let i = 0; i < limit; i++) {
    const req = send(email);
    if (i) req.set("X-Forwarded-For", "192.0.2." + i);
    await req.expect(401);
  }
  const blocked = await send(email).set("X-Forwarded-For", "192.0.2.99").expect(429);
  expect(blocked.body.error.code).toBe("RATE_LIMITED");
  expect(Number(blocked.headers["retry-after"])).toBeGreaterThan(0);
  expect(blocked.headers.ratelimit).toBeDefined();
  if (limiter === loginAccountLimiter) await send("separate@example.com").expect(401);
});
