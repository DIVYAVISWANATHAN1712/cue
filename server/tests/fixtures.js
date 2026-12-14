import { randomBytes } from "node:crypto";
import request from "supertest";
import app from "../src/app.js";
import { origin } from "./environment.js";
import { uniqueEmail } from "./database.js";

export function credentials() {
  return { name: "Cue Tester", email: uniqueEmail(), password: randomBytes(24).toString("hex") };
}

export async function browser() {
  const agent = request.agent(app);
  const token = await agent.get("/api/auth/csrf").expect(200);
  let csrf = token.body.data.csrfToken;
  function write(method, path) {
    return agent[method]("/api/" + path).set("Origin", origin).set("X-CSRF-Token", csrf);
  }
  return {
    agent, write,
    get: path => agent.get("/api/" + path),
    rotate: response => { csrf = response.body.data.csrfToken; },
  };
}

export async function account() {
  const client = await browser();
  const input = credentials();
  const response = await client.write("post", "auth/register").send(input).expect(201);
  client.rotate(response);
  return { ...client, input, id: response.body.data.user.id };
}

export const application = {
  company: "Cue [QA]", role: "Developer", employmentType: "Internship",
  applicationDate: "2024-02-29",
};

export async function create(client, fields = {}) {
  const response = await client.write("post", "applications")
    .send({ ...application, ...fields }).expect(201);
  return response.body.data;
}
