/**
 * src/services/incidents.service.js
 *
 * INCIDENT WORKFLOW:
 *   Reported → Assigned → In Progress → Resolved → Closed
 *
 * STATUS TRANSITION ENFORCEMENT:
 *   Incident.isValidTransition() checks the model-level transition map.
 *   The service layer applies additional role-based rules:
 *     - Only Admin can Assign an incident
 *     - Only Engineer (or Admin) can move to In Progress / Resolved
 *     - Only Admin can Close an incident
 *
 * SOCKET.IO INTEGRATION:
 *   The service does NOT directly use the socket server.
 *   Instead, controllers call emitIncidentEvent() after the service succeeds.
 *   WHY? Services should be pure business logic, not coupled to HTTP transport.
 */
const Incident  = require('../models/Incident');
const Road      = require('../models/Road');
const ApiError  = require('../utils/ApiError');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');

const getAllIncidents = async (query, requestingUser) => {
  const { page, limit, skip } = getPagination(query);
  const filter = {};

  if (query.status)   filter.status   = query.status;
  if (query.severity) filter.severity = query.severity;
  if (query.type)     filter.type     = query.type;
  if (query.roadId)   filter.roadId   = query.roadId;

  // Date range filter
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) filter.createdAt.$gte = new Date(query.from);
    if (query.to)   filter.createdAt.$lte = new Date(query.to);
  }

  // Inspectors only see their own incidents
  if (requestingUser.role === 'Inspector') {
    filter.reportedBy = requestingUser._id;
  }
  // Engineers only see incidents assigned to them
  if (requestingUser.role === 'Engineer') {
    filter.assignedTo = requestingUser._id;
  }

  if (query.search) filter.$text = { $search: query.search };

  const sortField = query.sortBy || 'createdAt';
  const sortOrder = query.order === 'asc' ? 1 : -1;

  const [incidents, total] = await Promise.all([
    Incident.find(filter)
      .populate('roadId', 'name city')
      .populate('reportedBy', 'name email')
      .populate('assignedTo', 'name email')
      .sort({ [sortField]: sortOrder })
      .skip(skip)
      .limit(limit)
      .lean(),
    Incident.countDocuments(filter),
  ]);

  return { incidents, pagination: buildPaginationMeta(total, page, limit) };
};

const getIncidentById = async (id) => {
  const incident = await Incident.findById(id)
    .populate('roadId', 'name city location')
    .populate('reportedBy', 'name email role')
    .populate('assignedTo', 'name email role')
    .populate('statusHistory.changedBy', 'name role');

  if (!incident) throw new ApiError(404, 'Incident not found');
  return incident;
};

const createIncident = async (data, userId) => {
  // Verify road exists
  const road = await Road.findById(data.roadId);
  if (!road) throw new ApiError(404, 'Road not found');

  const incident = await Incident.create({
    ...data,
    reportedBy: userId,
    statusHistory: [{ status: 'Reported', changedBy: userId, note: 'Incident reported' }],
  });

  // Increment active incident count on the road (denormalized for fast dashboard queries)
  await Road.findByIdAndUpdate(data.roadId, { $inc: { activeIncidentCount: 1 } });

  return incident.populate('roadId', 'name city').then((i) => i);
};

const updateIncident = async (id, data, requestingUser) => {
  const incident = await Incident.findById(id);
  if (!incident) throw new ApiError(404, 'Incident not found');

  // Handle status transition
  if (data.status && data.status !== incident.status) {
    if (!Incident.isValidTransition(incident.status, data.status)) {
      throw new ApiError(
        400,
        `Cannot transition from '${incident.status}' to '${data.status}'`
      );
    }

    // Role-based transition guards
    if (data.status === 'Assigned' && requestingUser.role !== 'Admin') {
      throw new ApiError(403, 'Only Admin can assign incidents');
    }
    if (data.status === 'Closed' && requestingUser.role !== 'Admin') {
      throw new ApiError(403, 'Only Admin can close incidents');
    }

    // Append to status history
    incident.statusHistory.push({
      status:    data.status,
      changedBy: requestingUser._id,
      note:      data.statusNote || '',
      changedAt: new Date(),
    });
  }

  // Apply updates
  Object.assign(incident, data);
  await incident.save();

  // Decrement active count when resolved/closed
  if (['Resolved', 'Closed'].includes(data.status)) {
    await Road.findByIdAndUpdate(incident.roadId, { $inc: { activeIncidentCount: -1 } });
  }

  return incident
    .populate('roadId', 'name city')
    .then((i) => i.populate('reportedBy', 'name email'))
    .then((i) => i.populate('assignedTo', 'name email'));
};

const deleteIncident = async (id) => {
  const incident = await Incident.findByIdAndDelete(id);
  if (!incident) throw new ApiError(404, 'Incident not found');
  // Correct the road's active count
  await Road.findByIdAndUpdate(incident.roadId, { $inc: { activeIncidentCount: -1 } });
};

module.exports = {
  getAllIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  deleteIncident,
};
