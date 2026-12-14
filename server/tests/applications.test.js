import { useDatabase } from "./database.js";
import { account, application, browser, create } from "./fixtures.js";

useDatabase();

test("anonymous reads and CSRF-valid anonymous writes require authentication", async () => {
  const guest = await browser();
  await guest.get("applications").expect(401);
  await guest.get("dashboard").expect(401);
  await guest.write("post", "applications").send(application).expect(401);
});

test("owner creates, reads, edits and deletes a normalized record", async () => {
  const user = await account();
  const record = await create(user, { company: " Acme ", applicationUrl: null });
  const path = "applications/" + record._id;
  expect(record).toMatchObject({ company: "Acme", applicationUrl: "", stage: "Applied",
    applicationDate: "2024-02-29T00:00:00.000Z", notes: [], deadlineStatus: "none" });
  expect(record).not.toHaveProperty("userId");
  expect(record).not.toHaveProperty("__v");
  const updated = await user.write("patch", path).send({ role: "Designer" }).expect(200);
  expect(updated.body.data.role).toBe("Designer");
  expect((await user.get(path).expect(200)).body.data).toEqual(updated.body.data);
  await user.write("delete", path).expect(200);
  await user.get(path).expect(404);
});

test("other owners see uniform missing responses for records and notes", async () => {
  const owner = await account();
  const other = await account();
  const record = await create(owner);
  const path = "applications/" + record._id;
  const notes = path + "/notes";
  const added = await owner.write("post", notes).send({ content: "private" }).expect(201);
  const note = notes + "/" + added.body.data.notes[0]._id;
  const missing = await other.get("applications/" + "0".repeat(24)).expect(404);
  expect(missing.body.error.code).toBe("NOT_FOUND");
  for (const [method, url, data] of [["get", path], ["patch", path, { role: "new" }],
    ["delete", path], ["post", notes, { content: "new" }], ["delete", note]]) {
    const response = await other.write(method, url).send(data).expect(404);
    expect(response.body).toEqual(missing.body);
  }
  expect((await other.get("applications")).body.data.pagination.total).toBe(0);
  expect((await other.get("dashboard")).body.data.total).toBe(0);
  const saved = (await owner.get(path)).body.data;
  expect(saved.role).toBe(record.role);
  expect(saved.notes).toHaveLength(1);
});

test("strict bodies, query strings and identifiers reject malformed inputs", async () => {
  const user = await account();
  const path = "applications/" + (await create(user))._id;
  await user.get("applications/bad").expect(400);
  await user.write("delete", path + "/notes/bad").expect(400);
  for (const query of ["page=1&page=2", "limit=101", "page=0", "page=1e2", "stage[x]=x",
    "sortBy=notes", "sortOrder=up", "deadlineStatus=later", "extra=true"]) {
    await user.get("applications?" + query).expect(400);
  }
  for (const field of ["userId", "_id", "notes", "stageHistory", "createdAt", "updatedAt", "$set"]) {
    const response = await user.write("patch", path).send({ [field]: "blocked" }).expect(400);
    expect(response.body.error.message).not.toContain(field);
  }
  for (const invalid of [{ role: " " }, { company: { $gt: "" } }, { stage: "Unknown" },
    { applicationUrl: "ftp://invalid" }, { role: "x".repeat(121) }, { applicationDate: "2025-02-29" }]) {
    await user.write("post", "applications").send({ ...application, ...invalid }).expect(400);
  }
  await user.write("patch", path).send({}).expect(400);
});

test("literal search, combined filters, stable pages and empty results", async () => {
  const user = await account();
  const first = await create(user, { company: "alpha", stage: "Offer", employmentType: "Full-time" });
  await create(user);
  await create(user);
  const list = async query => (await user.get("applications?" + query).expect(200)).body.data;
  expect((await list("search=%5Bqa%5D")).pagination.total).toBe(2);
  expect((await list("search=DEVELOPER")).pagination.total).toBe(3);
  expect((await list("stage=Offer&employmentType=Full-time")).items[0]._id).toBe(first._id);
  expect(await list("stage=Offer&employmentType=Internship")).toEqual({
    items: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
  });
  const query = "sortBy=company&sortOrder=asc&limit=2&page=";
  const page = await list(query + "1");
  expect(page.pagination.totalPages).toBe(2);
  expect(page.items[0]).toMatchObject({ _id: first._id, notesCount: 0, stageHistoryCount: 1 });
  expect(page.items[0]).not.toHaveProperty("notes");
  expect(page.items[0]).not.toHaveProperty("stageHistory");
  expect(page.items[1]._id < (await list(query + "2")).items[0]._id).toBe(true);
  expect((await list(query + "3")).items).toEqual([]);
});
