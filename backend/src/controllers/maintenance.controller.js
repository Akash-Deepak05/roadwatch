const maintenanceService = require('../services/maintenance.service');
const { sendSuccess }    = require('../utils/ApiResponse');

const getAllMaintenance = async (req, res, next) => {
  try {
    const { maintenance, pagination } = await maintenanceService.getAllMaintenance(req.query, req.user);
    sendSuccess(res, 200, maintenance, 'Maintenance records retrieved', pagination);
  } catch (err) { next(err); }
};

const getMaintenanceById = async (req, res, next) => {
  try {
    const record = await maintenanceService.getMaintenanceById(req.params.id);
    sendSuccess(res, 200, record);
  } catch (err) { next(err); }
};

const createMaintenance = async (req, res, next) => {
  try {
    const record = await maintenanceService.createMaintenance(req.body);
    sendSuccess(res, 201, record, 'Maintenance record created');
  } catch (err) { next(err); }
};

const updateMaintenance = async (req, res, next) => {
  try {
    const record = await maintenanceService.updateMaintenance(req.params.id, req.body, req.user);
    sendSuccess(res, 200, record, 'Maintenance record updated');
  } catch (err) { next(err); }
};

module.exports = { getAllMaintenance, getMaintenanceById, createMaintenance, updateMaintenance };
