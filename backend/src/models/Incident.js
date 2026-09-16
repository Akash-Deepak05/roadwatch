/**
 * src/models/Incident.js
 *
 * KEY DESIGN DECISIONS:
 *
 * 1. STATUS HISTORY (sub-document array):
 *    We embed status transitions inside the Incident document rather than
 *    using a separate IncidentHistory collection. WHY?
 *    - History is always read alongside the incident — embedding avoids JOINs
 *    - History array is bounded (a single incident won't have thousands of transitions)
 *    - Atomic updates: one document write, no cross-collection consistency issues
 *
 * 2. AI CLASSIFICATION (embedded object):
 *    The AI result is stored directly on the incident. The user can override
 *    the suggested type/severity — the override is captured in the main fields
 *    while the original AI result is preserved for audit.
 *
 * 3. REFERENCES vs EMBEDDING:
 *    roadId and reportedBy/assignedTo are ObjectId references. We use .populate()
 *    at query time. WHY references here?
 *    - A User record could be shared across thousands of incidents
 *    - Embedding would duplicate user data and make updates inconsistent
 *
 * INDEXES:
 *   status + severity: dashboard "Critical incidents needing attention"
 *   roadId: "all incidents on NH48"
 *   assignedTo: engineer's work queue
 *   createdAt: trending / time-based charts
 */
const mongoose = require('mongoose');

const statusHistorySchema = new mongoose.Schema(
  {
    status:    { type: String, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    note:      { type: String, default: '' },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false } // no extra _id on sub-documents
);

const aiClassificationSchema = new mongoose.Schema(
  {
    issueType:          { type: String },
    confidence:         { type: Number, min: 0, max: 1 },
    suggestedSeverity:  { type: String },
    description:        { type: String, default: '' },   // Gemini's natural-language analysis
    modelVersion:       { type: String, default: 'mock-v1.0' },
    classifiedAt:       { type: Date, default: Date.now },
  },
  { _id: false }
);

const incidentSchema = new mongoose.Schema(
  {
    roadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Road',
      required: [true, 'Road is required'],
    },

    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reporter is required'],
    },

    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    type: {
      type: String,
      enum: ['Pothole', 'Crack', 'Flooding', 'Damaged Sign', 'Broken Streetlight', 'Road Debris', 'Other'],
      required: [true, 'Incident type is required'],
    },

    severity: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      required: [true, 'Severity is required'],
    },

    description: {
      type: String,
      required: [true, 'Description is required'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },

    latitude:  { type: Number },
    longitude: { type: Number },

    imageUrl: {
      type: String,
      default: null,
    },

    status: {
      type: String,
      enum: ['Reported', 'Assigned', 'In Progress', 'Resolved', 'Closed'],
      default: 'Reported',
    },

    // Immutable status audit trail
    statusHistory: [statusHistorySchema],

    // AI classification result (null if no image uploaded or AI disabled)
    aiClassification: {
      type: aiClassificationSchema,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// ── Indexes ───────────────────────────────────────────────────────────────────
incidentSchema.index({ status: 1, severity: 1 }); // dashboard: active critical
incidentSchema.index({ roadId: 1 });               // incidents for a road
incidentSchema.index({ reportedBy: 1 });           // inspector's own incidents
incidentSchema.index({ assignedTo: 1 });           // engineer's work queue
incidentSchema.index({ createdAt: -1 });           // recent-first default sort
incidentSchema.index({ type: 1 });                 // filter by type
incidentSchema.index({ description: 'text' });     // keyword search

// ── Helpers ───────────────────────────────────────────────────────────────────
/**
 * Valid status transitions — prevents invalid workflow jumps.
 * E.g. an Inspector cannot jump a Reported incident directly to Closed.
 */
const VALID_TRANSITIONS = {
  Reported:    ['Assigned'],
  Assigned:    ['In Progress', 'Reported'], // can un-assign back to Reported
  'In Progress': ['Resolved'],
  Resolved:    ['Closed', 'In Progress'],   // can re-open if issue recurs
  Closed:      [],                          // terminal state
};

incidentSchema.statics.isValidTransition = function (from, to) {
  return (VALID_TRANSITIONS[from] || []).includes(to);
};

const Incident = mongoose.model('Incident', incidentSchema);
module.exports = Incident;
