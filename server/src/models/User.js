import mongoose from "mongoose";

// Exported so request validation normalizes email exactly like the model
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// bcrypt hashes are exactly 60 characters, so a plaintext password cannot be
// stored by mistake. No hashing is implemented in this stage.
const BCRYPT_HASH_PATTERN = /^\$2[abxy]\$\d{2}\$[./A-Za-z0-9]{53}$/;

// Removes the hash from every serialized form of a user document
const removePasswordHash = (doc, ret) => {
  delete ret.passwordHash;

  return ret;
};

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required."],
      trim: true,
      minlength: [2, "Name must be at least 2 characters."],
      maxlength: [80, "Name must be at most 80 characters."],
    },
    email: {
      type: String,
      required: [true, "Email is required."],
      trim: true,
      lowercase: true,
      maxlength: [254, "Email must be at most 254 characters."],
      match: [EMAIL_PATTERN, "Email address is invalid."],
    },
    passwordHash: {
      type: String,
      required: [true, "Password hash is required."],
      match: [BCRYPT_HASH_PATTERN, "Password hash is not a valid bcrypt hash."],
      select: false,
    },
  },
  {
    timestamps: true,
    // Indexes are built explicitly by initializeModels() after the database
    // connects, so nothing is created as a side effect of importing the model
    autoIndex: false,
    autoCreate: false,
    toJSON: { transform: removePasswordHash },
    toObject: { transform: removePasswordHash },
  }
);

// Enforces one account per email address. This index is the database's last
// line of defence against concurrent registrations. It does not replace
// handling the duplicate-key error (MongoServerError code 11000, HTTP 409) in
// the service layer, and it only exists once the indexes have been built.
userSchema.index({ email: 1 }, { unique: true });

const User = mongoose.model("User", userSchema);

export default User;
