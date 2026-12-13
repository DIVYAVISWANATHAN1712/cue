import { APPLICATION_STAGES } from "../models/Application.js";

export const TERMINAL_STAGES = Object.freeze(["Offer", "Rejected"]);
export const ACTIVE_STAGES = Object.freeze(
  APPLICATION_STAGES.filter((stage) => !TERMINAL_STAGES.includes(stage))
);

const windowEnd = (now) => new Date(now.getTime() + 72 * 60 * 60 * 1000);

export const deadlineFilter = (status, now) => {
  if (status === "none") return { deadline: null };
  if (!status) return {};
  return {
    stage: { $in: ACTIVE_STAGES },
    deadline: status === "upcoming"
      ? { $gte: now, $lte: windowEnd(now) }
      : { $lt: now },
  };
};

export const classifyDeadline = ({ stage, deadline }, now) => {
  if (deadline == null) return "none";
  if (TERMINAL_STAGES.includes(stage)) return "inactive";
  if (deadline < now) return "overdue";
  return deadline <= windowEnd(now) ? "upcoming" : "later";
};
