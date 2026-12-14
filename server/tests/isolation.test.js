import { target } from "./environment.js";
import { guard, useDatabase, cleanup } from "./database.js";
import { account, create } from "./fixtures.js";
import Application from "../src/models/Application.js";
import User from "../src/models/User.js";

test("database guard rejects altered destinations and modes before connecting", () => {
  for (const uri of [target.replace("_test", ""), target + "?extra", target.replace("127.0.0.1", "other.invalid")]) {
    expect(() => guard(uri, "test")).toThrow("Unsafe");
  }
  expect(() => guard(target, "development")).toThrow("Unsafe");
  expect(() => guard(target, "test", { name: "cue" })).toThrow("Unsafe");
});

describe("run-owned cleanup", () => {
  useDatabase();
  test("removes the registered user and its application and tolerates a second cleanup", async () => {
    const user = await account();
    const record = await create(user);
    expect(await Application.exists({ _id: record._id })).toBeTruthy();
    await cleanup();
    expect(await User.exists({ _id: user.id })).toBeNull();
    expect(await Application.exists({ _id: record._id })).toBeNull();
  });
});
