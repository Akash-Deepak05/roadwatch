/**
 * src/models/Maintenance.js
 *
 * A Maintenance record tracks the repair work done to resolve an Incident.
 * One Incident typically has one Maintenance record (1:1 in practice),
 * but the schema allows multiple records for recurring repairs.
 *
 * INDEXES:
 *   incidentId: quickly find maintenance for a given incident
 *   assignedEngineer + status: engineer's active jobs
 */
const mongoose = require('mongoose');

const maintenanceSchema = new mongoose.Schema(
  {
    incidentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      required: [true, 'Incident reference is required'],
    },

    assignedEngineer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Assigned engineer is required'],
    },

    status: {
      type: String,
      enum: ['Pending', 'Active', 'Completed', 'Cancelled'],
      default: 'Pending',
    },

    actionTaken: {
      type: String,
      maxlength: [3000, 'Action description cannot exceed 3000 characters'],
    },

    startDate: {
      type: Date,
    },

    completionDate: {
      type: Date,
    },

    // Cost in INR (local currency for Pune demo data)
    cost: {
      type: Number,
      min: [0, 'Cost cannot be negative'],
      default: 0,
    },

    notes: {
      type: String,
      maxlength: [2000, 'Notes cannot exceed 2000 characters'],
    },
  },
  {
    timestamps: true,
  }
);

// ── Indexes ───────────────────────────────────────────────────────────────────
maintenanceSchema.index({ incidentId: 1 });
maintenanceSchema.index({ assignedEngineer: 1, status: 1 }); // engineer's job queue
maintenanceSchema.index({ status: 1 });

const Maintenance = mongoose.model('Maintenance', maintenanceSchema);
module.exports = Maintenance;
