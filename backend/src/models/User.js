/**
 * src/models/User.js
 *
 * MONGODB / MONGOOSE CONCEPTS:
 *
 * Collection = a MongoDB table. Here: "users"
 * Document   = one record/row in the collection
 * Schema     = Mongoose's definition of document shape + validation rules
 * Model      = the interface used to create/query/update documents
 *
 * WHY Mongoose over raw MongoDB driver?
 *   - Schema validation at the application layer (not just DB)
 *   - Middleware hooks (pre-save password hashing)
 *   - Cleaner query API
 *   - Virtual fields (e.g., fullName)
 *
 * INDEXES:
 *   email: unique — enforced at DB level, prevents duplicate accounts.
 *   role:  plain index — we frequently filter users by role (e.g. GET /users?role=Engineer)
 */
const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,          // index: unique
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },

    passwordHash: {
      type: String,
      required: true,
      select: false,         // never returned by default in queries
    },

    role: {
      type: String,
      enum: ['Admin', 'Engineer', 'Inspector', 'Viewer'],
      default: 'Viewer',
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    // Optional: track last login for audit purposes
    lastLoginAt: {
      type: Date,
    },
  },
  {
    timestamps: true, // adds createdAt and updatedAt automatically
  }
);

// ── Indexes ───────────────────────────────────────────────────────────────────
// email unique index is created by `unique: true` above
userSchema.index({ role: 1 });     // filter users by role
userSchema.index({ isActive: 1 }); // filter active/inactive users

// ── Middleware ────────────────────────────────────────────────────────────────
/**
 * Pre-save hook: hash the password before storing.
 * WHY: We never store plain-text passwords. bcrypt is slow by design —
 * the salt rounds (12) make brute-force attacks computationally expensive.
 * Only re-hash if passwordHash has been modified (avoids re-hashing on other updates).
 */
userSchema.pre('save', async function (next) {
  if (!this.isModified('passwordHash')) return next();
  const salt = await bcrypt.genSalt(12);
  this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
  next();
});

// ── Instance Methods ──────────────────────────────────────────────────────────
/**
 * Compare a plain-text password against the stored hash.
 * Used during login.
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

/**
 * Return a safe user object (no passwordHash) for API responses.
 */
userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.passwordHash;
  return obj;
};

const User = mongoose.model('User', userSchema);
module.exports = User;
