const roadsService = require('../services/roads.service');
const { sendSuccess } = require('../utils/ApiResponse');

const getAllRoads = async (req, res, next) => {
  try {
    const { roads, pagination } = await roadsService.getAllRoads(req.query);
    sendSuccess(res, 200, roads, 'Roads retrieved', pagination);
  } catch (err) { next(err); }
};

const getRoadById = async (req, res, next) => {
  try {
    const road = await roadsService.getRoadById(req.params.id);
    sendSuccess(res, 200, road);
  } catch (err) { next(err); }
};

const createRoad = async (req, res, next) => {
  try {
    const road = await roadsService.createRoad(req.body);
    sendSuccess(res, 201, road, 'Road created');
  } catch (err) { next(err); }
};

const updateRoad = async (req, res, next) => {
  try {
    const road = await roadsService.updateRoad(req.params.id, req.body);
    sendSuccess(res, 200, road, 'Road updated');
  } catch (err) { next(err); }
};

const deleteRoad = async (req, res, next) => {
  try {
    await roadsService.deleteRoad(req.params.id);
    sendSuccess(res, 200, null, 'Road deleted');
  } catch (err) { next(err); }
};

module.exports = { getAllRoads, getRoadById, createRoad, updateRoad, deleteRoad };
