import { z } from "zod";
import {
  APPLICATION_STAGES, EMPLOYMENT_TYPES, FIELD_LIMITS, isHttpUrl,
} from "../models/Application.js";
import { parseDate } from "../utils/dates.js";

const id = z.string().regex(/^[a-f\d]{24}$/i, "Invalid identifier.");
export const applicationParams = z.strictObject({ id });
export const noteParams = z.strictObject({ id, noteId: id });

const requiredText = (max) => z.string().trim().min(1).max(max);
const optionalText = (max) => z.string().trim().max(max).nullable()
  .transform((value) => value ?? "");
const date = z.string().transform(parseDate).pipe(z.date({ error: "Invalid ISO date." }));
const stage = z.enum(APPLICATION_STAGES);
const employmentType = z.enum(EMPLOYMENT_TYPES);

const fields = {
  company: requiredText(FIELD_LIMITS.company),
  role: requiredText(FIELD_LIMITS.role),
  employmentType,
  applicationDate: date,
  deadline: date.nullable().optional(),
  compensation: optionalText(FIELD_LIMITS.compensation).optional(),
  applicationUrl: optionalText(FIELD_LIMITS.applicationUrl)
    .refine((url) => !url || isHttpUrl(url), "Invalid HTTP or HTTPS URL.")
    .optional(),
  stage,
};

export const createSchema = z.strictObject({ ...fields, stage: stage.default("Applied") });
export const patchSchema = z.strictObject(fields).partial()
  .refine((data) => Object.keys(data).length > 0, "Provide at least one field.");
export const noteSchema = z.strictObject({ content: requiredText(FIELD_LIMITS.note) });

const positiveInteger = (max) => z.string().regex(/^\d+$/, "Expected digits.")
  .transform(Number).pipe(z.int().min(1).max(max));

export const listSchema = z.strictObject({
  search: z.string().trim().max(100).optional(),
  stage: stage.optional(),
  employmentType: employmentType.optional(),
  deadlineStatus: z.enum(["upcoming", "overdue", "none"]).optional(),
  sortBy: z.enum(["createdAt", "applicationDate", "deadline", "company"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  page: positiveInteger(10000).default(1),
  limit: positiveInteger(100).default(20),
});
