import mongoose from "mongoose";
import Application, { APPLICATION_STAGES } from "../models/Application.js";
import { classifyDeadline, deadlineFilter } from "../utils/deadlines.js";
import { summary } from "./applicationService.js";

export async function getDashboard(userId) {
  const now = new Date();
  const facets = {
    stages: [{ $group: { _id: "$stage", count: { $sum: 1 } } }],
  };
  const alerts = ["upcoming", "overdue"];
  for (const status of alerts) {
    const match = { $match: deadlineFilter(status, now) };
    facets[status + "Count"] = [match, { $count: "count" }];
    facets[status] = [match, { $sort: { deadline: 1, _id: 1 } }, { $limit: 10 }];
  }

  const [result] = await Application.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    { $project: summary },
    { $facet: facets },
  ]);
  const stageCounts = Object.fromEntries(APPLICATION_STAGES.map((stage) => [stage, 0]));
  const dashboard = { total: 0, stageCounts };
  for (const { _id, count } of result.stages) {
    stageCounts[_id] = count;
    dashboard.total += count;
  }
  for (const status of alerts) {
    dashboard[status + "Count"] = result[status + "Count"][0]?.count ?? 0;
    dashboard[status] = result[status].map((item) => ({
      ...item, deadlineStatus: classifyDeadline(item, now),
    }));
  }
  return dashboard;
}
