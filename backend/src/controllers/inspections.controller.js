const inspectionsService = require('../services/inspections.service');
const storageService     = require('../services/storage.service');
const { sendSuccess }    = require('../utils/ApiResponse');

const getAllInspections = async (req, res, next) => {
  try {
    const { inspections, pagination } = await inspectionsService.getAllInspections(req.query, req.user);
    sendSuccess(res, 200, inspections, 'Inspections retrieved', pagination);
  } catch (err) { next(err); }
};

const getInspectionById = async (req, res, next) => {
  try {
    const inspection = await inspectionsService.getInspectionById(req.params.id);
    sendSuccess(res, 200, inspection);
  } catch (err) { next(err); }
};

const createInspection = async (req, res, next) => {
  try {
    // Handle multiple image uploads
    const images = [];
    if (req.files && req.files.length) {
      for (const file of req.files) {
        const url = await storageService.uploadFile(file, 'inspections');
        images.push(url);
      }
    }

    const inspection = await inspectionsService.createInspection(
      { ...req.body, images },
      req.user._id
    );
    sendSuccess(res, 201, inspection, 'Inspection recorded');
  } catch (err) { next(err); }
};

const updateInspection = async (req, res, next) => {
  try {
    const inspection = await inspectionsService.updateInspection(req.params.id, req.body, req.user);
    sendSuccess(res, 200, inspection, 'Inspection updated');
  } catch (err) { next(err); }
};

module.exports = { getAllInspections, getInspectionById, createInspection, updateInspection };
