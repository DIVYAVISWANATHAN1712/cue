import { jest } from "@jest/globals";
import Application from "../src/models/Application.js";
import { useDatabase } from "./database.js";
import { account, create } from "./fixtures.js";

useDatabase();

async function setup() {
  const user = await account();
  const record = await create(user);
  const path = "applications/" + record._id;
  return {
    user, record, notes: path + "/notes", owner: { userId: user.id, _id: record._id },
    change: stage => user.write("patch", path).send({ stage }),
    read: async () => (await user.get(path).expect(200)).body.data,
  };
}

test("round notes are validated, trimmed, identified and removable", async () => {
  const { user, notes, read } = await setup();
  for (const content of [" ", "a".repeat(2001)]) {
    await user.write("post", notes).send({ content }).expect(400);
  }
  const response = await user.write("post", notes).send({ content: " interview " }).expect(201);
  const [note] = response.body.data.notes;
  expect(note.content).toBe("interview");
  expect(Date.parse(note.createdAt)).toBeGreaterThan(0);
  await user.write("delete", notes + "/" + note._id).expect(200);
  await user.write("delete", notes + "/" + note._id).expect(404);
  expect((await read()).notes).toEqual([]);
});

test("initial entry, skipped stages, repeated updates and corrections preserve the chain", async () => {
  const { change, read } = await setup();
  for (const stage of ["Offer", "Offer", "Assessment"]) await change(stage).expect(200);
  expect((await read()).stageHistory.map(step => [step.previousStage, step.newStage]))
    .toEqual([[null, "Applied"], ["Applied", "Offer"], ["Offer", "Assessment"]]);
});

test("real concurrent writes record exactly the accepted transitions", async () => {
  const { change, read } = await setup();
  const stages = ["Offer", "Interview", "Assessment", "Rejected"];
  const results = await Promise.all(stages.map(change));
  const accepted = [];
  results.forEach((response, i) => {
    if (response.status === 200) {
      expect(response.body.data.stage).toBe(stages[i]);
      accepted.push(stages[i]);
    } else {
      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe("CONFLICT");
    }
  });
  expect(accepted.length).toBeGreaterThan(0);
  const final = await read();
  const steps = final.stageHistory.slice(1);
  expect(steps.map(s => s.newStage).sort()).toEqual(accepted.sort());
  let previous = "Applied";
  for (const step of steps) {
    expect(step.previousStage).toBe(previous);
    previous = step.newStage;
  }
  expect(final.stage).toBe(previous);
});

test("MongoDB permits only one final note and one final history entry", async () => {
  const { owner, user, notes, change, read } = await setup();
  const history = Array.from({ length: 99 }, (_, i) => ({
    previousStage: i === 0 ? null : i % 2 ? "Applied" : "Assessment",
    newStage: i % 2 ? "Assessment" : "Applied",
  }));
  await Application.updateOne(owner, {
    notes: Array.from({ length: 99 }, () => ({ content: "round" })), stageHistory: history,
  });
  const stages = ["Interview", "Offer", "Rejected"];
  const added = await Promise.all(stages.map(content => user.write("post", notes).send({ content })));
  const changed = await Promise.all(stages.map(change));
  for (const [results, status, code] of [[added, 201, "NOTES_LIMIT_REACHED"],
    [changed, 200, "HISTORY_LIMIT_REACHED"]]) {
    expect(results.map(r => r.status).sort()).toEqual([status, 409, 409]);
    for (const r of results.filter(r => r.status === 409)) expect(r.body.error.code).toBe(code);
  }
  const final = await read();
  expect(final.notes).toHaveLength(100);
  expect(final.stageHistory).toHaveLength(100);
  expect(final.stageHistory.at(-1)).toMatchObject({ previousStage: "Applied", newStage: final.stage });
});

test("simulated guard misses exhaust five attempts without a partial write", async () => {
  const { change, read, record } = await setup();
  const update = jest.spyOn(Application, "findOneAndUpdate").mockImplementation(() => ({ lean: async () => null }));
  try {
    const response = await change("Offer").expect(409);
    expect(response.body.error.code).toBe("CONFLICT");
    expect(update).toHaveBeenCalledTimes(5);
  } finally {
    update.mockRestore();
  }
  expect(await read()).toEqual(record);
});
