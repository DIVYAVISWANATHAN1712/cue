// Run from the repository root. No production startup module or real credentials.
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";

const root = fileURLToPath(new URL("../../", import.meta.url));
let checks = 0;
function check(ok, label) {
  if (!ok) throw new Error("Check failed: " + label);
  checks++;
}

function hygiene() {
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" });
  const files = new Set([
    ...git("diff", "HEAD", "--name-only", "-z").split("\0"),
    ...git("ls-files", "--others", "--exclude-standard", "-z").split("\0"),
  ].filter(Boolean));
  check(!git("ls-files", "server/.env", "client/.env").trim(), "tracked environment");
  for (const file of files) {
    check(/^(?:\.node-version|README\.md|docs\/[\w./-]+\.md|(?:client|server)\/(?:src|tests|verification)\/[\w./-]+\.(?:jsx?|mjs)|(?:client|server)\/package(?:-lock)?\.json)$/.test(file)
      && !/(^|\/)(node_modules|dist|coverage|\.env|logs)(\/|$)/.test(file), "unexpected path");
    const data = readFileSync(new URL("../../" + file, import.meta.url), "utf8");
    check(!/-{5}BEGIN [A-Z ]*PRIVATE KEY-{5}|eyJ[\w-]{12,}\.[\w-]+\.[\w-]+|mongodb(?:\+srv)?:\/\/[^/\s]+:[^/\s]+@|(?:JWT_SECRET|CSRF_SECRET|password)\s*[:=]\s*['"]?[\w+-]{30,}|[a-z]:[\\/]Users[\\/]|\/home\/[^/]+\/|gh[pousr]_[a-z0-9]{30,}/i.test(data), "sensitive material");
    check(!/[ \t]+\r?$/m.test(data), "trailing whitespace");
  }
  console.log(files.size, "candidate files scanned");
}

const target = "mongodb://127.0.0.1:27017/cue_test";
const options = { serverSelectionTimeoutMS: 5000, autoCreate: false, autoIndex: false };
const email = "cue-smoke-" + randomUUID() + "@example.com";
const secret = () => randomBytes(32).toString("hex");
const origin = "https://cue.invalid";
const db = mongoose.connection;

function guard(connection) {
  check(connection.readyState === 1 && connection.host === "127.0.0.1" &&
    connection.port === 27017 && connection.name === "cue_test", "isolated database");
}

async function cleanup() {
  guard(db);
  const users = db.collection("users");
  const ids = await users.distinct("_id", { email });
  const owned = { userId: { $in: ids } };
  await db.collection("applications").deleteMany(owned);
  await users.deleteMany({ email, _id: { $in: ids } });
  const audit = await mongoose.createConnection(target, options).asPromise();
  try {
    guard(audit);
    check(await audit.collection("users").countDocuments({ email }) === 0, "user cleanup");
    check(await audit.collection("applications").countDocuments(owned) === 0, "application cleanup");
    console.log("Independent synthetic cleanup verified");
  } finally {
    await audit.close();
  }
}

async function exercise(base) {
  const get = path => fetch(base + path, { redirect: "error" });
  const home = await get("/");
  const html = await home.text();
  check(home.status === 200 && html.includes('id="root"'), "React shell");
  check(home.headers.get("cache-control") === "no-cache", "HTML cache");
  const csp = home.headers.get("content-security-policy") || "";
  for (const directive of ["script-src 'self'", "style-src 'self'", "font-src 'self'", "frame-ancestors 'none'"]) {
    check(csp.includes(directive), directive);
  }
  check(!/unsafe-inline|unsafe-eval/.test(csp) && home.headers.has("strict-transport-security")
    && home.headers.get("x-content-type-options") === "nosniff", "production headers");
  check(!/<script(?![^>]*\bsrc=)|<style\b/i.test(html), "no inline code in entry HTML");
  const id = "a".repeat(24);
  for (const path of ["/login", "/register", "/dashboard", "/applications?view=board",
    "/applications/new", "/applications/" + id, "/applications/" + id + "/edit"]) {
    const response = await get(path);
    check(response.ok && await response.text() === html, "deep link " + path);
  }
  const assets = new Set(Array.from(html.matchAll(/(?:src|href)="(\/[^"]+)"/g), m => m[1]));
  check(assets.size >= 2, "asset references");
  for (const asset of assets) {
    const response = await get(asset);
    check(response.ok && !response.headers.get("content-type")?.includes("text/html"), "asset");
    if (asset.startsWith("/assets/")) check(response.headers.get("cache-control")?.includes("immutable"), "asset cache");
    if (asset.endsWith(".css")) {
      const css = await response.text();
      for (const match of css.matchAll(/url\(["']?(\/assets\/[\w.-]+\.woff2)/g)) assets.add(match[1]);
    } else await response.arrayBuffer();
  }
  for (const path of ["/assets/absent.js", "/missing.svg", "/applications/missing.css", "/unknown"]) {
    const response = await get(path);
    check(response.status === 404 && await response.text() !== html, "missing asset or page");
  }

  // Emulate HTTPS cookie delivery only to this ephemeral loopback server.
  const jar = new Map();
  let csrf;
  async function api(path, method = "GET", body, status = 200, site = origin) {
    guard(db);
    const headers = { Origin: site, Cookie: [...jar.values()].join("; ") };
    if (csrf) headers["X-CSRF-Token"] = csrf;
    if (body) headers["Content-Type"] = "application/json";
    const response = await fetch(base + "/api/" + path, {
      method, headers, body: JSON.stringify(body), redirect: "error",
    });
    check(response.status === status, method + " " + path + " status " + response.status);
    check(response.headers.get("cache-control") === "no-store" &&
      response.headers.get("content-type")?.includes("application/json"), "private JSON");
    for (const cookie of response.headers.getSetCookie()) {
      check(["Secure", "HttpOnly", "Path=/api", "SameSite=Strict"].every(flag =>
        cookie.split("; ").includes(flag)) && !/Domain=/i.test(cookie), "cookie flags");
      const pair = cookie.split(";")[0];
      const key = pair.split("=")[0];
      if (pair.endsWith("=")) jar.delete(key);
      else jar.set(key, pair);
    }
    const json = await response.json();
    if (json.data?.csrfToken) csrf = json.data.csrfToken;
    return json.data ?? json.error;
  }
  check((await api("health")).status === "healthy", "liveness");
  check((await api("missing", "GET", undefined, 404)).code === "NOT_FOUND", "API miss");
  await api("auth/me", "GET", undefined, 401);
  await api("auth/csrf");
  check(jar.has("cue_csrf") && !jar.has("cue_session"), "pre-auth cookie");
  const password = secret();
  const input = { name: "Cue Smoke", email, password };
  const refused = await api("auth/register", "POST", input, 403, "https://other.invalid");
  check(refused.code === "CSRF_ORIGIN_INVALID", "foreign origin");
  await api("auth/register", "POST", input, 201);
  check(jar.has("cue_session"), "session cookie");
  await api("auth/logout", "POST");
  check(!jar.size, "clear cookies");
  csrf = undefined;
  await api("auth/csrf");
  await api("auth/login", "POST", { email, password });
  check((await api("auth/me")).user.email === email, "identity");
  const item = await api("applications", "POST", {
    company: "Cue Smoke", role: "Tester", employmentType: "Internship", applicationDate: "2026-01-01",
  }, 201);
  const path = "applications/" + item._id;
  check((await api(path)).stage === "Applied", "read");
  check((await api(path, "PATCH", { stage: "Interview" })).stageHistory.length === 2, "update");
  check((await api("dashboard")).total === 1, "dashboard");
  await api(path, "DELETE");
  await api(path, "GET", undefined, 404);
}

async function smoke() {
  // dotenv resolves relative to cwd. Refuse to load the app if a file exists here.
  process.chdir(fileURLToPath(new URL("./", import.meta.url)));
  check(!existsSync(".env"), "clean smoke directory");
  Object.assign(process.env, {
    NODE_ENV: "production", PORT: "5000", CLIENT_URL: origin,
    JWT_SECRET: secret(), CSRF_SECRET: secret(),
    // Validation only. Never passed to a connect function.
    MONGODB_URI: "mongodb://127.0.0.1:1/unused?tls=true",
  });
  const { default: app } = await import("../src/app.js");
  const { default: env } = await import("../src/config/env.js");
  check(env.isProduction && !app.get("trust proxy"), "production middleware");
  await mongoose.connect(target, options);
  let server;
  try {
    guard(db);
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    await exercise("http://127.0.0.1:" + server.address().port);
  } finally {
    try {
      if (server?.listening) await new Promise(resolve => server.close(resolve));
      await cleanup();
    } finally {
      await mongoose.disconnect();
    }
  }
}

try {
  if (process.argv.includes("--hygiene")) hygiene();
  else await smoke();
  console.log(checks, "checks passed");
} catch (error) {
  console.error(error.message?.startsWith("Check failed:") ? error.message : error.name,
    error.stack?.match(/production-smoke\.mjs:\d+:\d+/)?.[0] || "");
  process.exitCode = 1;
}
