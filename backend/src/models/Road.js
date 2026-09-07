/**
 * src/models/Road.js
 *
 * INDEXES explained:
 *   city + condition: compound index for the most common dashboard query —
 *     "show me all Poor/Critical roads in Pune"
 *   status: frequently filtered in list views
 *   name: text index for keyword search (GET /roads?search=NH48)
 *
 * REFERENCES:
 *   Roads don't embed Incidents or Inspections. Instead, those collections
 *   reference Road by roadId. This avoids document bloat and unbounded arrays.
 *   (MongoDB document size limit: 16 MB — an active road could have thousands of incidents)
 */
const mongoose = require('mongoose');

const roadSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Road name is required'],
      trim: true,
      maxlength: [200, 'Name cannot exceed 200 characters'],
    },

    location: {
      type: String,
      required: [true, 'Location description is required'],
      trim: true,
    },

    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },

    // GeoJSON-style coordinates stored as plain numbers for simplicity.
    // For production geospatial queries, switch to GeoJSON + 2dsphere index.
    latitude: {
      type: Number,
      required: [true, 'Latitude is required'],
      min: [-90, 'Latitude must be ≥ -90'],
      max: [90,  'Latitude must be ≤ 90'],
    },

    longitude: {
      type: Number,
      required: [true, 'Longitude is required'],
      min: [-180, 'Longitude must be ≥ -180'],
      max: [180,  'Longitude must be ≤ 180'],
    },

    condition: {
      type: String,
      enum: ['Excellent', 'Good', 'Fair', 'Poor', 'Critical'],
      default: 'Good',
    },

    roadType: {
      type: String,
      enum: ['Highway', 'City Road', 'Rural', 'Bridge', 'Expressway'],
      required: [true, 'Road type is required'],
    },

    status: {
      type: String,
      enum: ['Active', 'Under Maintenance', 'Closed'],
      default: 'Active',
    },

    lastInspectionDate: {
      type: Date,
    },

    // Denormalized count for quick dashboard aggregations (updated via hooks)
    activeIncidentCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// ── Indexes ───────────────────────────────────────────────────────────────────
roadSchema.index({ city: 1, condition: 1 }); // compound: "Poor roads in Pune"
roadSchema.index({ status: 1 });
roadSchema.index({ roadType: 1 });
roadSchema.index({ name: 'text', location: 'text' }); // full-text search

const Road = mongoose.model('Road', roadSchema);
module.exports = Road;
