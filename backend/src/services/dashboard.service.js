/**
 * src/services/dashboard.service.js
 *
 * WHY MONGODB AGGREGATION?
 *   Instead of loading thousands of documents into Node.js memory and computing
 *   stats in JavaScript, we push the aggregation work to MongoDB.
 *   Aggregation pipelines run in the database — much faster and more memory-efficient.
 *
 * Promise.all() runs all aggregation queries in PARALLEL — so the dashboard
 * endpoint is as fast as the slowest individual query, not the sum of all.
 */
const Incident    = require('../models/Incident');
const Road        = require('../models/Road');
const Maintenance = require('../models/Maintenance');

const getDashboardStatistics = async () => {
  const [
    totalRoads,
    roadsByCondition,
    totalIncidents,
    incidentsByStatus,
    incidentsBySeverity,
    incidentsByType,
    recentIncidents,
    incidentsOverTime,
    avgResolutionTime,
    maintenanceCostTotal,
  ] = await Promise.all([

    // ── Roads ──────────────────────────────────────────────────────────────
    Road.countDocuments(),

    Road.aggregate([
      { $group: { _id: '$condition', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),

    // ── Incidents ─────────────────────────────────────────────────────────
    Incident.countDocuments(),

    Incident.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),

    Incident.aggregate([
      { $group: { _id: '$severity', count: { $sum: 1 } } },
    ]),

    Incident.aggregate([
      { $group: { _id: '$type', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),

    // ── Recent incidents (last 10) ────────────────────────────────────────
    Incident.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('roadId', 'name city')
      .populate('reportedBy', 'name')
      .lean(),

    // ── Incidents over last 30 days (daily buckets) ───────────────────────
    Incident.aggregate([
      {
        $match: {
          createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),

    // ── Average resolution time (Reported → Resolved, in hours) ──────────
    Incident.aggregate([
      { $match: { status: { $in: ['Resolved', 'Closed'] } } },
      {
        $project: {
          resolutionHours: {
            $divide: [
              { $subtract: ['$updatedAt', '$createdAt'] },
              3600000, // ms → hours
            ],
          },
        },
      },
      { $group: { _id: null, avgHours: { $avg: '$resolutionHours' } } },
    ]),

    // ── Total maintenance cost ────────────────────────────────────────────
    Maintenance.aggregate([
      { $match: { status: 'Completed' } },
      { $group: { _id: null, total: { $sum: '$cost' } } },
    ]),
  ]);

  // ── Derived quick-look numbers ────────────────────────────────────────────
  const statusMap = Object.fromEntries(incidentsByStatus.map((s) => [s._id, s.count]));

  return {
    roads: {
      total: totalRoads,
      byCondition: roadsByCondition,
    },
    incidents: {
      total: totalIncidents,
      active:   (statusMap['Reported'] || 0) + (statusMap['Assigned'] || 0) + (statusMap['In Progress'] || 0),
      critical: 0, // filled below
      resolved: (statusMap['Resolved'] || 0) + (statusMap['Closed'] || 0),
      byStatus:   incidentsByStatus,
      bySeverity: incidentsBySeverity,
      byType:     incidentsByType,
      overTime:   incidentsOverTime,
    },
    recentIncidents,
    performance: {
      avgResolutionHours: avgResolutionTime[0]?.avgHours?.toFixed(1) || 0,
      totalMaintenanceCost: maintenanceCostTotal[0]?.total || 0,
    },
  };
};

// Fill in critical count separately (could be in the aggregation above but kept readable)
const getCriticalCount = async () =>
  Incident.countDocuments({ severity: 'Critical', status: { $nin: ['Resolved', 'Closed'] } });

module.exports = { getDashboardStatistics, getCriticalCount };
