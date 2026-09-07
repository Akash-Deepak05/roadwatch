/**
 * src/models/Inspection.js
 *
 * An Inspection records a periodic road survey by an Inspector.
 * It updates the parent Road's `condition` and `lastInspectionDate`.
 *
 * INDEXES:
 *   roadId + inspectionDate: "most recent inspections for road X"
 *   inspectorId: "all inspections done by Inspector Y"
 */
const mongoose = require('mongoose');

const inspectionSchema = new mongoose.Schema(
  {
    roadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Road',
      required: [true, 'Road is required'],
    },

    inspectorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Inspector is required'],
    },

    condition: {
      type: String,
      enum: ['Excellent', 'Good', 'Fair', 'Poor', 'Critical'],
      required: [true, 'Condition assessment is required'],
    },

    notes: {
      type: String,
      maxlength: [3000, 'Notes cannot exceed 3000 characters'],
    },

    inspectionDate: {
      type: Date,
      required: [true, 'Inspection date is required'],
      default: Date.now,
    },

    // Array of uploaded image URLs for this inspection
    images: [{ type: String }],
  },
  {
    timestamps: true,
  }
);

// ── Indexes ───────────────────────────────────────────────────────────────────
inspectionSchema.index({ roadId: 1, inspectionDate: -1 }); // recent inspections per road
inspectionSchema.index({ inspectorId: 1 });
inspectionSchema.index({ inspectionDate: -1 });            // global recent inspections

const Inspection = mongoose.model('Inspection', inspectionSchema);
module.exports = Inspection;
