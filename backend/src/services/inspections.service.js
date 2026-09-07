const Inspection = require('../models/Inspection');
const Road       = require('../models/Road');
const ApiError   = require('../utils/ApiError');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');

const getAllInspections = async (query, requestingUser) => {
  const { page, limit, skip } = getPagination(query);
  const filter = {};

  if (query.roadId)      filter.roadId      = query.roadId;
  if (query.condition)   filter.condition   = query.condition;
  if (query.inspectorId) filter.inspectorId = query.inspectorId;

  // Inspectors see only their own unless they're admin
  if (requestingUser.role === 'Inspector') {
    filter.inspectorId = requestingUser._id;
  }

  const [inspections, total] = await Promise.all([
    Inspection.find(filter)
      .populate('roadId', 'name city')
      .populate('inspectorId', 'name email')
      .sort({ inspectionDate: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Inspection.countDocuments(filter),
  ]);

  return { inspections, pagination: buildPaginationMeta(total, page, limit) };
};

const getInspectionById = async (id) => {
  const inspection = await Inspection.findById(id)
    .populate('roadId', 'name city location')
    .populate('inspectorId', 'name email');
  if (!inspection) throw new ApiError(404, 'Inspection not found');
  return inspection;
};

const createInspection = async (data, inspectorId) => {
  const road = await Road.findById(data.roadId);
  if (!road) throw new ApiError(404, 'Road not found');

  const inspection = await Inspection.create({ ...data, inspectorId });

  // Update road's condition and lastInspectionDate
  await Road.findByIdAndUpdate(data.roadId, {
    condition: data.condition,
    lastInspectionDate: data.inspectionDate || new Date(),
  });

  return inspection;
};

const updateInspection = async (id, data, requestingUser) => {
  const inspection = await Inspection.findById(id);
  if (!inspection) throw new ApiError(404, 'Inspection not found');

  // Only the inspector who created it (or admin) can update
  if (
    requestingUser.role !== 'Admin' &&
    inspection.inspectorId.toString() !== requestingUser._id.toString()
  ) {
    throw new ApiError(403, 'Not authorised to update this inspection');
  }

  Object.assign(inspection, data);
  await inspection.save();
  return inspection;
};

module.exports = { getAllInspections, getInspectionById, createInspection, updateInspection };
