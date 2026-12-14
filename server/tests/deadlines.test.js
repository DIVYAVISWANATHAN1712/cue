import Application from "../src/models/Application.js";
import { classifyDeadline, deadlineFilter } from "../src/utils/deadlines.js";
import { useDatabase } from "./database.js";
import { account, create, application } from "./fixtures.js";

useDatabase();

test("classification and MongoDB predicates agree at both inclusive boundaries", async () => {
  const user = await account();
  const owner = { userId: user.id, _id: (await create(user))._id };
  const now = new Date("2030-05-01T12:00:00Z");
  const end = 72 * 3600000;
  for (const [ms, status] of [[-1, "overdue"], [0, "upcoming"], [end, "upcoming"], [end + 1, "later"]]) {
    const deadline = new Date(+now + ms);
    await Application.updateOne(owner, { deadline });
    expect(classifyDeadline({ stage: "Applied", deadline }, now)).toBe(status);
    for (const filter of ["upcoming", "overdue"]) {
      const found = await Application.exists({ ...owner, ...deadlineFilter(filter, now) });
      expect(Boolean(found)).toBe(status === filter);
    }
  }
});

test("past deadlines cannot be introduced, but overdue records remain editable", async () => {
  const user = await account();
  const past = new Date(Date.now() - 86400000);
  const rejected = await user.write("post", "applications").send({ ...application, deadline: past }).expect(400);
  expect(rejected.body.error.code).toBe("DEADLINE_IN_PAST");
  const record = await create(user);
  const patch = fields => user.write("patch", "applications/" + record._id).send(fields);
  await patch({ deadline: past }).expect(400);
  await Application.updateOne({ userId: user.id, _id: record._id }, { deadline: past });
  await patch({ role: "Editor" }).expect(200);
  await patch({ deadline: past }).expect(200);
  await patch({ deadline: "2020-01-01" }).expect(400);
  const cleared = await patch({ deadline: null }).expect(200);
  expect(cleared.body.data).toMatchObject({ deadline: null, deadlineStatus: "none" });
});

test("terminal deadlines remain visible but never trigger alerts until reactivated", async () => {
  const user = await account();
  const record = await create(user);
  for (const [delta, status] of [[3600000, "upcoming"], [-3600000, "overdue"]]) {
    const deadline = new Date(Date.now() + delta);
    await Application.updateOne({ userId: user.id, _id: record._id }, { deadline });
    const change = stage => user.write("patch", "applications/" + record._id).send({ stage }).expect(200);
    for (const stage of ["Offer", "Rejected"]) {
      expect((await change(stage)).body.data).toMatchObject({ deadlineStatus: "inactive", deadline: deadline.toISOString() });
      const filtered = await user.get("applications?deadlineStatus=" + status).expect(200);
      expect(filtered.body.data.items).toEqual([]);
      const dashboard = (await user.get("dashboard").expect(200)).body.data;
      expect(dashboard[status + "Count"]).toBe(0);
      expect(dashboard.stageCounts[stage]).toBe(1);
    }
    expect((await change("Interview")).body.data.deadlineStatus).toBe(status);
  }
});

test("dashboard zero fills stages, counts all matches and returns the earliest ten per list", async () => {
  const user = await account();
  const dashboard = async () => (await user.get("dashboard").expect(200)).body.data;
  expect(await dashboard()).toEqual({
    total: 0, stageCounts: { Applied: 0, Assessment: 0, Interview: 0, Offer: 0, Rejected: 0 },
    upcoming: [], overdue: [], upcomingCount: 0, overdueCount: 0,
  });
  const missing = await create(user);
  const now = Date.now();
  for (const sign of [-1, 1]) {
    await Application.insertMany(Array.from({ length: 11 }, (_, i) => ({
      ...application, userId: user.id, deadline: new Date(now + sign * 3600000 + (10 - i) * 1000),
    })));
  }
  const data = await dashboard();
  expect(data.total).toBe(23);
  expect(data.stageCounts.Applied).toBe(23);
  for (const status of ["upcoming", "overdue"]) {
    expect(data[status + "Count"]).toBe(11);
    expect(data[status]).toHaveLength(10);
    const response = await user.get("applications?sortBy=deadline&sortOrder=asc&deadlineStatus=" + status).expect(200);
    expect(data[status]).toEqual(response.body.data.items.slice(0, 10));
    const times = data[status].map(row => Date.parse(row.deadline));
    expect(times).toEqual(Array.from({ length: 10 }, (_, i) =>
      now + (status === "upcoming" ? 3600000 : -3600000) + i * 1000));
  }
  const none = await user.get("applications?deadlineStatus=none").expect(200);
  expect(none.body.data.items.map(row => row._id)).toEqual([missing._id]);
  for (const order of ["asc", "desc"]) {
    const list = await user.get("applications?sortBy=deadline&limit=100&sortOrder=" + order).expect(200);
    expect(list.body.data.items.at(-1)._id).toBe(missing._id);
  }
});
