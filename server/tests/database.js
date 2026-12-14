import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import { target } from "./environment.js";
import User from "../src/models/User.js";
import Application from "../src/models/Application.js";

const options = { autoIndex: false, autoCreate: false, serverSelectionTimeoutMS: 5000 };
const db = mongoose.connection;
const emails = new Set();

export function guard(uri, mode, connection) {
  if (mode !== "test" || uri !== target || (connection &&
    (connection.name !== "cue_test" || connection.host !== "127.0.0.1" ||
      connection.port !== 27017 || connection.readyState !== 1))) {
    throw new Error("Unsafe test database target");
  }
}

function assertConnected() {
  guard(process.env.MONGODB_URI, process.env.NODE_ENV, db);
}

export function uniqueEmail() {
  assertConnected();
  const email = "cue6-" + randomUUID() + "@example.com";
  emails.add(email);
  return email;
}

function counts() {
  const dev = db.getClient().db("cue");
  return Promise.all(["users", "applications"].map(name => dev.collection(name).countDocuments()));
}

export async function cleanup() {
  assertConnected();
  const users = { email: { $in: [...emails] } };
  const ids = await User.distinct("_id", users);
  const apps = { userId: { $in: ids } };
  await Application.deleteMany(apps);
  await User.deleteMany({ ...users, _id: { $in: ids } });

  const audit = await mongoose.createConnection(target, options).asPromise();
  try {
    expect(await audit.db.collection("users").countDocuments(users)).toBe(0);
    expect(await audit.db.collection("applications").countDocuments(apps)).toBe(0);
    emails.clear();
  } finally {
    await audit.close();
  }
}

export function useDatabase() {
  let before;
  beforeAll(async () => {
    guard(process.env.MONGODB_URI, process.env.NODE_ENV);
    await mongoose.connect(target, options);
    assertConnected();
    before = await counts();
    await User.createIndexes();
    await Application.createIndexes();
  });
  beforeEach(assertConnected);
  afterEach(cleanup);
  afterAll(async () => {
    try {
      if (before) {
        if (emails.size) await cleanup();
        expect(await counts()).toEqual(before);
      }
    } finally {
      await mongoose.disconnect();
    }
  });
}
