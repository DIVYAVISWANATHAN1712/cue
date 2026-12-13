import mongoose from "mongoose";

export const APPLICATION_STAGES = Object.freeze([
  "Applied",
  "Assessment",
  "Interview",
  "Offer",
  "Rejected",
]);

export const EMPLOYMENT_TYPES = Object.freeze(["Internship", "Full-time"]);

// Upper bound for each embedded array. This validator runs on save() and
// validate() only. Atomic update operators such as $push and $addToSet bypass
// array-level validators, so the service layer must also enforce these limits
// when it adds notes or stage history entries.
export const MAX_EMBEDDED_ITEMS = 100;
export const FIELD_LIMITS = Object.freeze({
  company: 120,
  role: 120,
  compensation: 100,
  applicationUrl: 2048,
  note: 2000,
});

const maxEmbeddedItems = {
  validator: (items) => items.length <= MAX_EMBEDDED_ITEMS,
  message: `A maximum of ${MAX_EMBEDDED_ITEMS} items is allowed.`,
};

export const isHttpUrl = (value) => {
  if (!/^https?:\/\//i.test(value)) {
    return false;
  }

  try {
    new URL(value);

    return true;
  } catch {
    return false;
  }
};

const noteSchema = new mongoose.Schema(
  {
    content: {
      type: String,
      required: [true, "Note content is required."],
      trim: true,
      maxlength: [FIELD_LIMITS.note, "Note content must be at most 2000 characters."],
    },
  },
  // Each note gets its own generated _id and a creation timestamp
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Stage changes are appended by the service layer together with the stage
// update. Skipped stages and corrections are allowed, so no transition rules
// are enforced here.
const stageHistorySchema = new mongoose.Schema(
  {
    // null marks the initial entry
    previousStage: {
      type: String,
      enum: [...APPLICATION_STAGES, null],
      default: null,
    },
    newStage: {
      type: String,
      enum: [...APPLICATION_STAGES],
      required: [true, "New stage is required."],
    },
    changedAt: {
      type: Date,
      default: Date.now,
      required: [true, "Change timestamp is required."],
    },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User is required."],
    },
    company: {
      type: String,
      required: [true, "Company is required."],
      trim: true,
      maxlength: [FIELD_LIMITS.company, "Company must be at most 120 characters."],
    },
    role: {
      type: String,
      required: [true, "Role is required."],
      trim: true,
      maxlength: [FIELD_LIMITS.role, "Role must be at most 120 characters."],
    },
    employmentType: {
      type: String,
      enum: {
        values: [...EMPLOYMENT_TYPES],
        message: "Employment type must be Internship or Full-time.",
      },
      required: [true, "Employment type is required."],
    },
    compensation: {
      type: String,
      trim: true,
      maxlength: [FIELD_LIMITS.compensation, "Compensation must be at most 100 characters."],
      default: "",
    },
    applicationUrl: {
      type: String,
      trim: true,
      maxlength: [FIELD_LIMITS.applicationUrl, "Application URL must be at most 2048 characters."],
      default: "",
      validate: {
        validator: (value) => value === "" || isHttpUrl(value),
        message: "Application URL must be a valid http or https URL.",
      },
    },
    applicationDate: {
      type: Date,
      required: [true, "Application date is required."],
    },
    // Past deadlines are allowed here. Rules about new or changed deadlines
    // belong in request validation and business logic.
    deadline: {
      type: Date,
      default: null,
    },
    stage: {
      type: String,
      enum: {
        values: [...APPLICATION_STAGES],
        message: "Stage is not a recognised recruitment stage.",
      },
      required: [true, "Stage is required."],
      default: "Applied",
    },
    notes: {
      type: [noteSchema],
      default: [],
      validate: maxEmbeddedItems,
    },
    stageHistory: {
      type: [stageHistorySchema],
      default: [],
      validate: maxEmbeddedItems,
    },
  },
  {
    timestamps: true,
    // Indexes are built explicitly by initializeModels() after the database
    // connects, so nothing is created as a side effect of importing the model
    autoIndex: false,
    autoCreate: false,
  }
);

// Every access pattern starts with the owning user, so each index leads with
// userId. No standalone userId index is needed because these are prefixes.

// A user's applications, newest first (also serves plain per-user lookups)
applicationSchema.index({ userId: 1, createdAt: -1 });

// Filtering and counting a user's applications by stage
applicationSchema.index({ userId: 1, stage: 1 });

// Upcoming and overdue deadline queries for a user
applicationSchema.index({ userId: 1, deadline: 1 });

const Application = mongoose.model("Application", applicationSchema);

export default Application;
