// Read-only check of the staged Stage 6 change. Run it after staging:
//   node server/tests/staging.mjs
// It never opens server/.env and never prints matched text, only file names
// and the name of the pattern that matched. It is not part of the Jest suite.
import { execFileSync, spawnSync } from "node:child_process";
import { isDeepStrictEqual } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

// Exactly the paths the approved plan allows in the index
const ALLOWED = [
  "server/package.json",
  "server/package-lock.json",
  "server/jest.config.js",
  "server/tests/environment.js",
  "server/tests/database.js",
  "server/tests/fixtures.js",
  "server/tests/isolation.test.js",
  "server/tests/auth.test.js",
  "server/tests/http.test.js",
  "server/tests/limits.test.js",
  "server/tests/applications.test.js",
  "server/tests/workflow.test.js",
  "server/tests/deadlines.test.js",
  "server/tests/staging.mjs",
  "README.md",
  "docs/CODE0_USAGE.md",
  "docs/TEST_REPORT.md",
  "docs/ai-evidence/activity-07-automated-testing.md",
  "docs/ai-evidence/transcripts/activity-07-01-prompt.md",
  "docs/ai-evidence/transcripts/activity-07-02-plan.md",
  "docs/ai-evidence/transcripts/activity-07-03-report.md",
];

// Paths that must never be staged
const FORBIDDEN = [
  [/(^|\/)\.env($|\.(?!example$))/, "environment file"],
  [/(^|\/)node_modules\//, "node_modules"],
  [/(^|\/)coverage\//, "coverage output"],
  [/(^|\/)\.code0\//, "CodeZero metadata"],
  [/(^|\/)(dist|build)\//, "build output"],
  [/\.log$/, "log file"],
  [/^client\//, "frontend file"],
];

// Credential-shaped content. Only the pattern name is ever reported.
const SECRET_PATTERNS = [
  [/\b[0-9a-fA-F]{64,}\b/, "64+ hexadecimal characters"],
  [/eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]*/, "JWT-shaped value"],
  [/mongodb(?:\+srv)?:\/\/[^<\s:@/]+:[^<\s@]+@/, "credentialed MongoDB URI"],
  [/\$2[abxy]\$\d{2}\$[./A-Za-z0-9]{53}/, "bcrypt hash"],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "private key block"],
  [/(?:JWT|CSRF)_SECRET\s*=\s*[A-Za-z0-9_-]{20,}/, "secret assignment"],
];

const git = (args) =>
  execFileSync("git", ["-C", root, ...args], { encoding: "utf8", maxBuffer: 512 * 1024 * 1024 });
const gitStatus = (args) =>
  spawnSync("git", ["-C", root, ...args], { encoding: "utf8", maxBuffer: 512 * 1024 * 1024 });
const lines = (text) => text.split(/\r?\n/).filter(Boolean);

let passed = 0;
let failed = 0;

function check(label, ok, detail = "") {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? "  -- " + detail : ""}`);
}

const staged = lines(git(["diff", "--cached", "--name-only"]));

// 1. The index holds exactly the allowed paths
const missing = ALLOWED.filter((file) => !staged.includes(file));
const extra = staged.filter((file) => !ALLOWED.includes(file));
check("the index contains exactly the 21 allowed paths", missing.length === 0 && extra.length === 0 && staged.length === ALLOWED.length,
  `staged ${staged.length}, missing ${JSON.stringify(missing)}, unexpected ${JSON.stringify(extra)}`);

// 2. Nothing forbidden is staged
const forbidden = staged.flatMap((file) => FORBIDDEN.filter(([re]) => re.test(file)).map(([, name]) => `${file} (${name})`));
check("no environment file, node_modules, coverage, build, log, frontend or CodeZero metadata path is staged", forbidden.length === 0, forbidden.join("; "));

// 3. server/.env is ignored and untracked. Its contents are never read.
check("server/.env is ignored by git", gitStatus(["check-ignore", "-q", "server/.env"]).status === 0);
check("server/.env is not tracked", git(["ls-files", "server/.env"]).trim() === "");
check("server/.env.example is not ignored", gitStatus(["check-ignore", "-q", "server/.env.example"]).status === 1);
const trackedEnv = lines(git(["ls-files"])).filter((file) => /(^|\/)\.env($|\.(?!example$))/.test(file));
check("no environment file other than .env.example is tracked", trackedEnv.length === 0, trackedEnv.join(", "));
check("generated directories are ignored (coverage, node_modules)",
  gitStatus(["check-ignore", "-q", "server/coverage/x"]).status === 0 && gitStatus(["check-ignore", "-q", "server/node_modules/x"]).status === 0);

// 4. Whitespace and carriage returns in the staged content
check("git diff --cached --check reports no problems", gitStatus(["diff", "--cached", "--check"]).status === 0);
check("no staged file contains a carriage return", gitStatus(["grep", "--cached", "-lP", "\\x0d", "--", ...staged]).status === 1);

// 5. Credential patterns in the staged text. The lockfile only holds integrity hashes, so it is skipped.
const findings = [];
for (const file of staged) {
  if (file.endsWith("package-lock.json")) continue;
  const text = git(["show", `:${file}`]);
  for (const [re, name] of SECRET_PATTERNS) {
    if (re.test(text)) findings.push(`${file} (${name})`);
  }
}
check("no credential-shaped value in any staged file", findings.length === 0, findings.join("; "));

// 6. Dependency changes: only jest, supertest and two scripts were added
const readJson = (spec) => JSON.parse(git(["show", spec]));
const before = readJson("HEAD:server/package.json");
const after = readJson(":server/package.json");
const addedScripts = Object.keys(after.scripts ?? {}).filter((name) => !(name in (before.scripts ?? {}))).sort();
const changedScripts = Object.keys(before.scripts ?? {}).filter((name) => before.scripts[name] !== after.scripts?.[name]);
const { scripts: ignoredBefore, devDependencies: noDevBefore, ...restBefore } = before;
const { scripts: ignoredAfter, devDependencies: noDevAfter, ...restAfter } = after;
check("production dependencies and every other package.json field are unchanged", isDeepStrictEqual(restBefore, restAfter));
check("package.json adds only the test and test:coverage scripts", JSON.stringify(addedScripts) === JSON.stringify(["test", "test:coverage"]) && changedScripts.length === 0,
  `added ${JSON.stringify(addedScripts)}, changed ${JSON.stringify(changedScripts)}`);
check("devDependencies are exactly jest ^30 and supertest ^7",
  isDeepStrictEqual(Object.keys(after.devDependencies ?? {}).sort(), ["jest", "supertest"]) &&
  /^\^30\./.test(after.devDependencies.jest) && /^\^7\./.test(after.devDependencies.supertest) && !before.devDependencies);

const lockBefore = readJson("HEAD:server/package-lock.json");
const lockAfter = readJson(":server/package-lock.json");
const existing = Object.keys(lockBefore.packages).filter((key) => key !== "");
const altered = existing.filter((key) => !isDeepStrictEqual(lockBefore.packages[key], lockAfter.packages[key]));
const added = Object.keys(lockAfter.packages).filter((key) => !(key in lockBefore.packages));
const notDev = added.filter((key) => !lockAfter.packages[key].dev && !lockAfter.packages[key].devOptional);
const offRegistry = added.filter((key) => {
  const { resolved } = lockAfter.packages[key];
  return resolved !== undefined && !resolved.startsWith("https://registry.npmjs.org/");
});
check(`all ${existing.length} existing lockfile entries are unchanged`, altered.length === 0, `${altered.length} changed`);
check(`all ${added.length} added lockfile entries are development-only`, added.length > 0 && notDev.length === 0, `${notDev.length} without a dev flag`);
check("added lockfile entries resolve only from the npm registry", offRegistry.length === 0, `${offRegistry.length} elsewhere`);
check("lockfile root matches package.json (dependencies and devDependencies)",
  isDeepStrictEqual(lockAfter.packages[""].dependencies, after.dependencies) &&
  isDeepStrictEqual(lockAfter.packages[""].devDependencies, after.devDependencies));

console.log(`\nSTAGING CHECK: ${passed} passed, ${failed} failed`);
process.exitCode = failed === 0 ? 0 : 1;
