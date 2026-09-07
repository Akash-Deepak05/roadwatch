const Maintenance = require('../models/Maintenance');
const Incident    = require('../models/Incident');
const ApiError    = require('../utils/ApiError');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');

const getAllMaintenance = async (query, requestingUser) => {
  const { page, limit, skip } = getPagination(query);
  const filter = {};

  if (query.status)   filter.status   = query.status;
  if (query.incidentId) filter.incidentId = query.incidentId;

  // Engineers see only their own jobs
  if (requestingUser.role === 'Engineer') {
    filter.assignedEngineer = requestingUser._id;
  }

  const [records, total] = await Promise.all([
    Maintenance.find(filter)
      .populate('incidentId', 'type severity status roadId')
      .populate('assignedEngineer', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Maintenance.countDocuments(filter),
  ]);

  return { maintenance: records, pagination: buildPaginationMeta(total, page, limit) };
};

const getMaintenanceById = async (id) => {
  const record = await Maintenance.findById(id)
    .populate({
      path: 'incidentId',
      populate: { path: 'roadId', select: 'name city' },
    })
    .populate('assignedEngineer', 'name email');
  if (!record) throw new ApiError(404, 'Maintenance record not found');
  return record;
};

const createMaintenance = async (data) => {
  const incident = await Incident.findById(data.incidentId);
  if (!incident) throw new ApiError(404, 'Incident not found');

  const record = await Maintenance.create(data);
  return record;
};

const updateMaintenance = async (id, data, requestingUser) => {
  const record = await Maintenance.findById(id);
  if (!record) throw new ApiError(404, 'Maintenance record not found');

  // Engineers can only update their own records
  if (
    requestingUser.role === 'Engineer' &&
    record.assignedEngineer.toString() !== requestingUser._id.toString()
  ) {
    throw new ApiError(403, 'Not authorised to update this maintenance record');
  }

  Object.assign(record, data);
  await record.save();
  return record;
};

module.exports = { getAllMaintenance, getMaintenanceById, createMaintenance, updateMaintenance };
