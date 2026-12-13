import mongoose from "mongoose";
import Application, { MAX_EMBEDDED_ITEMS } from "../models/Application.js";
import AppError from "../utils/AppError.js";
import { classifyDeadline, deadlineFilter } from "../utils/deadlines.js";

const options = { returnDocument: "after", runValidators: true };
const requireRecord = (record) => {
  if (!record) throw new AppError("Application or note not found.", 404, "NOT_FOUND");
  return record;
};

const present = (record, now = new Date()) => {
  const { userId, __v, ...data } = requireRecord(record);
  return { ...data, deadlineStatus: classifyDeadline(data, now) };
};

const checkDeadline = (deadline, now) => {
  if (deadline && deadline < now) {
    throw new AppError("Deadline cannot be in the past.", 400, "DEADLINE_IN_PAST");
  }
};

export async function createApplication(userId, data) {
  const now = new Date();
  checkDeadline(data.deadline, now);
  const record = await Application.create({
    ...data, userId,
    stageHistory: [{ previousStage: null, newStage: data.stage, changedAt: now }],
  });
  return present(record.toObject(), now);
}

export async function getApplication(userId, id) {
  return present(await Application.findOne({ _id: id, userId }).lean());
}

export async function deleteApplication(userId, id) {
  const record = requireRecord(await Application.findOneAndDelete({ _id: id, userId }).lean());
  return { _id: record._id };
}

export async function updateApplication(userId, id, data) {
  const owner = { _id: id, userId };
  for (let attempt = 0; attempt < 5; attempt++) {
    const current = requireRecord(
      await Application.findOne(owner, { stage: 1, deadline: 1, "stageHistory": 1 }).lean()
    );
    const now = new Date();
    const filter = { ...owner };
    const change = { $set: data };
    if (data.deadline && +data.deadline === +current.deadline) {
      filter.deadline = current.deadline;
    } else {
      checkDeadline(data.deadline, now);
    }
    if (data.stage !== undefined) {
      // Even a same-stage write must not overwrite a concurrent transition.
      filter.stage = current.stage;
      if (data.stage !== current.stage) {
        if (current.stageHistory.length >= MAX_EMBEDDED_ITEMS) {
          throw new AppError("Stage history is full.", 409, "HISTORY_LIMIT_REACHED");
        }
        filter["stageHistory." + (MAX_EMBEDDED_ITEMS - 1)] = { $exists: false };
        change.$push = {
          stageHistory: { previousStage: current.stage, newStage: data.stage, changedAt: now },
        };
      }
    }
    const record = await Application.findOneAndUpdate(filter, change, options).lean();
    if (record) return present(record, now);
  }
  requireRecord(await Application.exists(owner));
  throw new AppError("Application changed. Reload and retry.", 409, "CONFLICT");
}

export async function addNote(userId, id, { content }) {
  const owner = { _id: id, userId };
  const note = { _id: new mongoose.Types.ObjectId(), content, createdAt: new Date() };
  const record = await Application.findOneAndUpdate(
    { ...owner, ["notes." + (MAX_EMBEDDED_ITEMS - 1)]: { $exists: false } },
    { $push: { notes: note } }, options
  ).lean();
  if (!record) {
    requireRecord(await Application.exists(owner));
    throw new AppError("Note limit reached.", 409, "NOTES_LIMIT_REACHED");
  }
  return present(record);
}

export async function deleteNote(userId, id, noteId) {
  return present(await Application.findOneAndUpdate(
    { _id: id, userId, "notes._id": noteId },
    { $pull: { notes: { _id: noteId } } }, options
  ).lean());
}

export const summary = {
  company: 1, role: 1, employmentType: 1, compensation: 1, applicationUrl: 1,
  applicationDate: 1, deadline: 1, stage: 1, createdAt: 1, updatedAt: 1,
  notesCount: { $size: { $ifNull: ["$notes", []] } },
  stageHistoryCount: { $size: { $ifNull: ["$stageHistory", []] } },
};

export async function listApplications(userId, query) {
  const now = new Date();
  const { page, limit, sortBy, sortOrder, stage, employmentType, search, deadlineStatus } = query;
  const filter = { userId: new mongoose.Types.ObjectId(userId) };
  if (stage) filter.stage = stage;
  if (employmentType) filter.employmentType = employmentType;
  if (deadlineStatus) filter.$and = [deadlineFilter(deadlineStatus, now)];
  if (search) {
    const literal = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ company: literal }, { role: literal }];
  }

  const direction = sortOrder === "asc" ? 1 : -1;
  const project = { ...summary };
  const sort = {};
  if (sortBy === "deadline") {
    project.noDeadline = { $eq: [{ $ifNull: ["$deadline", null] }, null] };
    sort.noDeadline = 1;
  }
  sort[sortBy] = direction;
  sort._id = direction;
  const aggregate = Application.aggregate([
    { $match: filter }, { $project: project }, { $sort: sort },
    { $skip: (page - 1) * limit }, { $limit: limit }, { $unset: "noDeadline" },
  ]);
  if (sortBy === "company") aggregate.collation({ locale: "en", strength: 2 });
  const [rows, total] = await Promise.all([aggregate, Application.countDocuments(filter)]);
  return {
    items: rows.map((row) => present(row, now)),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}
