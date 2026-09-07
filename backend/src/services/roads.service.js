/**
 * src/services/roads.service.js
 *
 * All road business logic lives here. Controllers call these functions
 * and just handle HTTP concerns (req parsing, res sending).
 *
 * QUERYING STRATEGY:
 *   - We build the MongoDB filter object incrementally before executing the query
 *   - This avoids N+1 problems and keeps all DB logic in the service layer
 *   - Text search uses MongoDB's $text operator (requires text index on the schema)
 */
const Road    = require('../models/Road');
const ApiError = require('../utils/ApiError');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');

const getAllRoads = async (query) => {
  const { page, limit, skip } = getPagination(query);
  const filter = {};

  if (query.city)      filter.city      = { $regex: query.city, $options: 'i' };
  if (query.condition) filter.condition = query.condition;
  if (query.status)    filter.status    = query.status;
  if (query.roadType)  filter.roadType  = query.roadType;
  if (query.search)    filter.$text     = { $search: query.search };

  const sortField = query.sortBy || 'createdAt';
  const sortOrder = query.order === 'asc' ? 1 : -1;

  const [roads, total] = await Promise.all([
    Road.find(filter).sort({ [sortField]: sortOrder }).skip(skip).limit(limit).lean(),
    Road.countDocuments(filter),
  ]);

  return { roads, pagination: buildPaginationMeta(total, page, limit) };
};

const getRoadById = async (id) => {
  const road = await Road.findById(id).lean();
  if (!road) throw new ApiError(404, 'Road not found');
  return road;
};

const createRoad = async (data) => {
  const road = await Road.create(data);
  return road;
};

const updateRoad = async (id, data) => {
  const road = await Road.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  if (!road) throw new ApiError(404, 'Road not found');
  return road;
};

const deleteRoad = async (id) => {
  const road = await Road.findByIdAndDelete(id);
  if (!road) throw new ApiError(404, 'Road not found');
};

module.exports = { getAllRoads, getRoadById, createRoad, updateRoad, deleteRoad };
