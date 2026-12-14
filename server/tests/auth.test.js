import { useDatabase } from "./database.js";
import { account, browser, credentials } from "./fixtures.js";

useDatabase();

function publicUser(response) {
  expect(Object.keys(response.body.data.user).sort()).toEqual(["createdAt", "email", "id", "name"]);
  expect(response.text.includes("passwordHash")).toBe(false);
}

test("registration normalizes email, starts a session and rejects a duplicate", async () => {
  const client = await browser();
  const input = credentials();
  const response = await client.write("post", "auth/register")
    .send({ ...input, email: " " + input.email.toUpperCase() + " " }).expect(201);
  publicUser(response);
  expect(response.body.data.user.email).toBe(input.email);
  client.rotate(response);
  const me = await client.get("auth/me").expect(200);
  publicUser(me);
  expect(me.body.data.user.id).toBe(response.body.data.user.id);
  const duplicate = await client.write("post", "auth/register").send(input).expect(409);
  expect(duplicate.body.error.code).toBe("EMAIL_ALREADY_REGISTERED");
});

test("invalid registration values fail before account creation", async () => {
  const client = await browser();
  for (const patch of [{ name: " " }, { email: "invalid" }, { admin: true },
    { password: "short" }, { password: "é".repeat(37) }, { password: "a".repeat(14) + "\0" }]) {
    const response = await client.write("post", "auth/register")
      .send({ ...credentials(), ...patch }).expect(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  }
});

test("login gives the same error for unknown email and wrong password", async () => {
  const { input } = await account();
  const client = await browser();
  const other = credentials();
  const login = data => client.write("post", "auth/login").send(data);
  const wrong = await login({ email: input.email, password: other.password }).expect(401);
  const absent = await login({ email: other.email, password: input.password }).expect(401);
  expect(wrong.body.error.code).toBe("INVALID_CREDENTIALS");
  expect(absent.body).toEqual(wrong.body);
  const ok = await login({ email: input.email.toUpperCase(), password: input.password }).expect(200);
  publicUser(ok);
  client.rotate(ok);
  await client.get("auth/me").expect(200);
  const logout = await client.write("post", "auth/logout").expect(200);
  for (const name of ["cue_session", "cue_csrf"]) {
    expect(logout.headers["set-cookie"].some(value => value.startsWith(name + "=;") &&
      value.includes("1970") && value.includes("Path=/api"))).toBe(true);
  }
  await client.get("auth/me").expect(401);
});
