import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { once } from "node:events";

let checks = 0;
export function check(ok, label) {
  if (!ok) throw new Error("Failed check: " + label);
  checks++;
}
export const report = () => console.log(checks, "checks passed");

export function hygiene() {
  const cwd = fileURLToPath(new URL("../../", import.meta.url));
  const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  git("check-ignore", "server/.env");
  check(!git("ls-files", "server/.env"), "environment file untracked");
  const files = git("diff", "--cached", "--name-only").split("\n");
  check(files.length === 22, "staged count");
  for (const file of files) {
    check(/^(README\.md|docs\/.*\.md|server\/(src\/.*\.js|verification\/stage45-(helpers|verify)\.mjs))$/.test(file)
      && !/node_modules|\.env|\.pem|\.key/.test(file), "path " + file);
    const data = git("show", ":" + file);
    check(!/(?:JWT_SECRET|CSRF_SECRET)\s*=\s*['"]?[a-z0-9_-]{40,}|-{5}BEGIN [A-Z0-9 ]*PRIVATE KEY-{5}|mongodb(?:\+srv)?:\/\/[^/\s]+:[^/\s]+@|eyJ[\w-]{12,}\.[\w-]+\.[\w-]+|\$2[aby]\$\d\d\$[./a-z0-9]{53}/i.test(data), "sensitive values " + file);
  }
}

const random = () => randomBytes(32).toString("hex");
const base = "mongodb://127.0.0.1:27017/";
const origin = "http://localhost:5173";
const options = { serverSelectionTimeoutMS: 5000, autoIndex: false, autoCreate: false };

function client(url) {
  const cookies = new Map();
  let csrf;
  return async (method, path, body, expected = 200, token = true, site = origin) => {
    const headers = { Origin: site, Cookie: [...cookies.values()].join("; ") };
    if (body) headers["Content-Type"] = "application/json";
    if (token && csrf) headers["X-CSRF-Token"] = csrf;
    const response = await fetch(url + path, {
      method, headers, body: body == null ? undefined : JSON.stringify(body),
    });
    for (const value of response.headers.getSetCookie()) {
      cookies.set(value.split("=")[0], value.split(";")[0]);
    }
    const json = await response.json();
    check([expected].flat().includes(response.status), method + " " + path + " got " + response.status);
    check(json.success === response.ok && response.headers.get("cache-control") === "no-store", "envelope/cache");
    if (json.data?.csrfToken) csrf = json.data.csrfToken;
    if (!path.startsWith("/auth")) {
      check(!/("userId"|"__v"|"passwordHash"|"stack"|"csrfToken"|mongodb:\/\/)/.test(JSON.stringify(json)), "response fields");
    }
    return json.data ?? json.error;
  };
}

export async function run(test) {
  Object.assign(process.env, {
    NODE_ENV: "test", PORT: "5000", CLIENT_URL: origin, MONGODB_URI: base + "cue_test",
    JWT_SECRET: random(), CSRF_SECRET: random(),
  });
  const { default: app } = await import("../src/app.js");
  const { default: A } = await import("../src/models/Application.js");
  const { default: User } = await import("../src/models/User.js");
  const emails = [random(), random()].map(id => id.slice(0, 24) + "@example.com");
  await mongoose.connect(base + "cue_test", options);
  const db = mongoose.connection;
  let server;
  const counts = () => Promise.all(["users", "applications"].map(name =>
    db.getClient().db("cue").collection(name).countDocuments()));
  try {
    check(db.name === "cue_test", "database guard");
    const before = await counts();
    try {
      server = app.listen(0, "127.0.0.1");
      await once(server, "listening");
      const url = "http://127.0.0.1:" + server.address().port + "/api";
      const clients = [];
      for (const email of emails) {
        const request = client(url);
        await request("GET", "/auth/csrf");
        const { user } = await request("POST", "/auth/register", {
          name: "Cue Test", email, password: random(),
        }, 201);
        clients.push({ request, id: user.id });
      }
      await test(A, clients, client(url));
    } finally {
      if (server?.listening) await new Promise(resolve => server.close(resolve));
      const ids = await User.distinct("_id", { email: { $in: emails } });
      const filter = { userId: { $in: ids } };
      const appIds = await A.distinct("_id", filter);
      await A.deleteMany({ ...filter, _id: { $in: appIds } });
      await User.deleteMany({ _id: { $in: ids } });
      const audit = await mongoose.createConnection(base + "cue_test", options).asPromise();
      try {
        check(!await audit.db.collection("users").countDocuments({ email: { $in: emails } }), "user cleanup");
        check(!await audit.db.collection("applications").countDocuments(filter), "application cleanup");
      } finally {
        await audit.close();
      }
      check(String(before) === String(await counts()), "development counts");
      console.log("Independent cleanup and development counts passed");
    }
  } finally {
    await mongoose.disconnect();
  }
}
