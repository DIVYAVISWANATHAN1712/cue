// Node 22, installed server dependencies and localhost MongoDB on 27017.
import { check, hygiene, report, run } from "./stage45-helpers.mjs";
import { classifyDeadline, deadlineFilter } from "../src/utils/deadlines.js";

async function verify(A, [{ request: a, id: userId }, { request: b }], guest) {
  const root = "/applications";
  const dash = "/dashboard";
  const input = { company: "Cue [A]", role: "Developer", employmentType: "Internship", applicationDate: "2024-02-29" };
  const create = fields => a("POST", root, { ...input, ...fields }, 201);
  const list = search => a("GET", root + "?" + search);
  for (const path of [root, dash]) await guest("GET", path, null, 401);
  await a("POST", root, input, 403, false);
  await a("POST", root, input, 403, true, "https://other.example");
  const empty = await a("GET", dash);
  check(empty.total === 0 && Object.keys(empty.stageCounts).length === 5, "empty dashboard");
  for (const query of ["limit=101", "page=0", "page=1&page=2", "stage[x]=a", "sortBy=notes", "deadlineStatus=later"]) {
    await a("GET", root + "?" + query, null, 400);
  }
  for (const invalid of [{ applicationDate: "2025-02-29" }, { company: " " }, { stage: "Bad" },
    { applicationUrl: "ftp://invalid" }, { role: "x".repeat(121) }, { deadline: "2020-01-01" }]) {
    await a("POST", root, { ...input, ...invalid }, 400);
  }
  await a("GET", root + "/bad", null, 400);
  const initial = await create({});
  const path = root + "/" + initial._id;
  const notes = path + "/notes";
  check(initial.stage === "Applied" && initial.stageHistory.length === 1 &&
    initial.stageHistory[0].previousStage === null && initial.deadlineStatus === "none", "initial history");
  for (const patch of [{}, { notes: [] }, { stageHistory: [] }, { userId }, { _id: initial._id },
    { createdAt: "x" }, { updatedAt: "x" }, { company: { $gt: "" } }, { unexpectedMarker: true }]) {
    const err = await a("PATCH", path, patch, 400);
    check(!err.message.includes("unexpectedMarker"), "generic validation");
  }
  await a("POST", notes, { content: "  " }, 400);
  await a("POST", notes, { content: "x".repeat(2001) }, 400);
  const noted = await a("POST", notes, { content: " round one " }, 201);
  const notePath = notes + "/" + noted.notes[0]._id;
  check(noted.notes[0].content === "round one" && noted.notes[0].createdAt, "note metadata");
  for (const [method, url, body] of [["GET", path], ["PATCH", path, { role: "Other" }],
    ["DELETE", path], ["POST", notes, { content: "x" }], ["DELETE", notePath]]) {
    check((await b(method, url, body, 404)).code === "NOT_FOUND", "owner scope");
  }
  check((await b("GET", root)).pagination.total === 0 && (await b("GET", dash)).total === 0, "isolated lists");
  await a("DELETE", notePath);
  await a("DELETE", notePath, null, 404);
  const same = await a("PATCH", path, { stage: "Applied", compensation: null });
  check(!same.notes.length && same.stageHistory.length === 1 && same.compensation === "", "same stage");
  const owner = { _id: initial._id, userId };
  const now = new Date();
  for (const [delta, status] of [[-1,"overdue"], [0,"upcoming"], [259200000,"upcoming"], [259200001,"later"]]) {
    const deadline = new Date(+now + delta);
    await A.updateOne(owner, { deadline });
    check(classifyDeadline({ deadline, stage: "Applied" }, now) === status, "boundary classification");
    for (const filter of ["upcoming", "overdue"]) {
      check(Boolean(await A.exists({ ...owner, ...deadlineFilter(filter, now) })) === (filter === status), "boundary match");
    }
  }
  const past = new Date(+now - 86400000);
  await A.updateOne(owner, { deadline: past });
  await a("PATCH", path, { role: "Engineer" });
  await a("PATCH", path, { deadline: past });
  check((await a("PATCH", path, { deadline: "2021-01-01" }, 400)).code === "DEADLINE_IN_PAST", "past change");
  for (const stage of ["Rejected","Offer"]) {
    check((await a("PATCH", path, { stage })).deadlineStatus === "inactive", "inactive");
    check(!(await list("deadlineStatus=overdue")).items.length && !(await a("GET", dash)).overdueCount, "inactive alerts");
  }
  check((await a("PATCH", path, { stage: "Applied" })).deadlineStatus === "overdue", "reactivation");
  const other = await create({ company: "alpha", employmentType: "Full-time" });
  for (let i = 0; i < 11; i++) await create({ company: "Beta", deadline: new Date(+now + 3600000 + i) });
  const dashboard = await a("GET", dash);
  check(dashboard.total === 13 && dashboard.stageCounts.Applied === 13 && dashboard.upcomingCount === 11 &&
    dashboard.upcoming.length === 10 && dashboard.overdueCount === 1 && dashboard.overdue[0]._id === initial._id, "dashboard");
  check((await list("search=%5Ba%5D")).pagination.total === 1, "literal search");
  check((await list("search=ENGINEER")).pagination.total === 1, "role search");
  check((await list("stage=Offer&deadlineStatus=upcoming")).pagination.total === 0, "combined filters");
  check((await list("deadlineStatus=none&employmentType=Full-time")).items[0]._id === other._id, "none filter");
  for (const order of ["asc","desc"]) {
    const rows = (await list("sortBy=deadline&sortOrder=" + order)).items;
    check(rows.at(-1)._id === other._id && !("notes" in rows[0]) && "stageHistoryCount" in rows[0], "summary/null last");
  }
  const page = await list("sortBy=company&sortOrder=asc&limit=2");
  check(page.items[0]._id === other._id && page.pagination.totalPages === 7, "company and pagination");
  check(!(await list("page=999")).items.length, "past end");
  await a("PATCH", path, { deadline: null });
  const get = () => a("GET", path);
  const before = await get();
  const stages = ["Offer","Rejected","Interview","Assessment"];
  const results = await Promise.all(stages.map(stage => a("PATCH", path, { stage }, [200,409])));
  const after = await get();
  const transitions = after.stageHistory.slice(before.stageHistory.length);
  const success = results.filter(r => r._id);
  check(success.length > 0 && transitions.length === success.length, "transition count");
  let previous = before.stage;
  for (const step of transitions) {
    check(step.previousStage === previous && success.some(r => r.stage === step.newStage), "history chain");
    previous = step.newStage;
  }
  check(previous === after.stage && new Set(transitions.map(t => t.newStage)).size === success.length, "no lost entries");
  const original = A.findOneAndUpdate;
  let misses = 0;
  try {
    A.findOneAndUpdate = () => ({ lean() { misses++; return null; } });
    const err = await a("PATCH", path, { stage: "Applied" }, 409);
    check(err.code === "CONFLICT" && misses === 5, "retry exhaustion");
  } finally {
    A.findOneAndUpdate = original;
  }
  check((await get()).stageHistory.length === after.stageHistory.length, "conflict unchanged");
  await A.updateOne(owner, {
    notes: Array.from({length: 99}, () => ({ content: "round" })),
    stageHistory: Array(99).fill(after.stageHistory.at(-1)),
  });
  const pushes = await Promise.all(stages.map(content => a("POST", notes, { content }, [201,409])));
  check(pushes.filter(r => r.code === "NOTES_LIMIT_REACHED").length === 3, "notes guard");
  const races = await Promise.all(stages.filter(s => s !== after.stage).map(stage => a("PATCH", path, { stage }, [200,409])));
  check(races.filter(r => r.code === "HISTORY_LIMIT_REACHED").length === 2, "history guard");
  const capped = await get();
  check(capped.notes.length === 100 && capped.stageHistory.length === 100, "caps");
  await a("DELETE", path);
  await a("GET", path, null, 404);
}

try {
  if (process.argv.includes("--hygiene")) hygiene();
  else await run(verify);
  report();
} catch (error) {
  console.error(error.message.startsWith("Failed check:") ? error.message : error.name,
    error.cause?.code ?? error.code ?? "",
    error.stack?.split("\n").filter(line => line.includes("stage45-")).join("\n"));
  process.exitCode = 1;
}
