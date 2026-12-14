import { jest } from "@jest/globals";
import request from "supertest";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import app from "../src/app.js";
import env from "../src/config/env.js";
import User from "../src/models/User.js";
import { signSessionToken } from "../src/utils/tokens.js";
import { origin } from "./environment.js";
import { account, application, browser, credentials } from "./fixtures.js";
import { useDatabase } from "./database.js";

useDatabase();

test("anonymous CSRF and authenticated cookies are host-only and restricted to the API", async () => {
  const client = await browser();
  const csrf = await client.get("auth/csrf").expect("Cache-Control", "no-store").expect(200);
  expect(Object.keys(csrf.body.data)).toEqual(["csrfToken"]);
  const registered = await client.write("post", "auth/register").send(credentials()).expect(201);
  expect(registered.body.data.csrfToken !== csrf.body.data.csrfToken).toBe(true);
  const cookies = registered.headers["set-cookie"];
  expect(cookies.map(value => value.split("=")[0]).sort()).toEqual(["cue_csrf", "cue_session"]);
  for (const cookie of cookies) {
    for (const flag of ["HttpOnly", "SameSite=Strict", "Path=/api"]) {
      expect(cookie.includes(flag)).toBe(true);
    }
    expect(/; (Domain=|Secure)/i.test(cookie)).toBe(false);
  }
});

test("mutations enforce CSRF and origin, with Referer fallback", async () => {
  const client = await account();
  const post = () => client.write("post", "applications").send(application);
  for (const req of [post().unset("X-CSRF-Token"), post().set("X-CSRF-Token", "invalid")]) {
    const res = await req.expect(403);
    expect(res.body.error.code).toBe("CSRF_TOKEN_INVALID");
  }
  const foreign = "https://other.invalid";
  for (const req of [post().set("Origin", foreign), post().unset("Origin").set("Referer", foreign),
    post().unset("Origin")]) {
    const res = await req.expect(403);
    expect(res.body.error.code).toBe("CSRF_ORIGIN_INVALID");
  }
  await post().unset("Origin").set("Referer", origin + "/form").expect(201);
});

test("missing, malformed, modified and expired synthetic sessions are unauthenticated", async () => {
  const { id } = await account();
  const { token } = signSessionToken(id);
  const parts = token.split(".");
  parts[2] = (parts[2][0] === "a" ? "b" : "a") + parts[2].slice(1);
  const expired = jwt.sign({}, env.jwtSecret, {
    subject: id, jwtid: randomUUID(), issuer: "cue-api", audience: "cue-web", expiresIn: -60,
  });
  for (const value of [null, "invalid", parts.join("."), expired]) {
    const req = request(app).get("/api/auth/me");
    if (value) req.set("Cookie", "cue_session=" + value);
    const response = await req.expect(401);
    expect(response.body.error.code).toBe("UNAUTHENTICATED");
  }
});

test("JSON parser rejects malformed and oversized requests", async () => {
  const post = () => request(app).post("/api/auth/login").type("json");
  await post().send("{").expect(400);
  await post().send({ data: "x".repeat(102401) }).expect(413);
});

test("simulated database failure yields a generic HTTP 500 without private details", async () => {
  const client = await account();
  const log = jest.spyOn(console, "error").mockImplementation(() => {});
  jest.spyOn(User, "findById").mockImplementationOnce(() => { throw new Error("private-marker"); });
  const response = await client.get("auth/me").expect(500);
  expect(response.body).toEqual({ success: false, error: {
    code: "INTERNAL_SERVER_ERROR", message: "An unexpected error occurred.",
  } });
  expect(JSON.stringify(log.mock.calls).includes("private-marker")).toBe(false);
});
