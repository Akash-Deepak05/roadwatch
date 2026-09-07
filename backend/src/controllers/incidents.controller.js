const incidentsService = require('../services/incidents.service');
const storageService   = require('../services/storage.service');
const aiService        = require('../services/ai.service');
const { emitIncidentEvent } = require('../sockets/incident.socket');
const { sendSuccess }  = require('../utils/ApiResponse');

const getAllIncidents = async (req, res, next) => {
  try {
    const { incidents, pagination } = await incidentsService.getAllIncidents(req.query, req.user);
    sendSuccess(res, 200, incidents, 'Incidents retrieved', pagination);
  } catch (err) { next(err); }
};

const getIncidentById = async (req, res, next) => {
  try {
    const incident = await incidentsService.getIncidentById(req.params.id);
    sendSuccess(res, 200, incident);
  } catch (err) { next(err); }
};

const createIncident = async (req, res, next) => {
  try {
    let imageUrl = null;
    let aiClassification = null;

    // Handle image upload if a file was provided
    if (req.file) {
      imageUrl = await storageService.uploadFile(req.file, 'incidents');

      // Run AI classification on the uploaded image
      try {
        const result = await aiService.classifyImage(req.file.path, req.file.filename);
        aiClassification = result;
      } catch (aiErr) {
        // AI failure is non-fatal — log it but continue
        console.warn('AI classification failed:', aiErr.message);
      }
    }

    const incident = await incidentsService.createIncident(
      { ...req.body, imageUrl, aiClassification },
      req.user._id
    );

    // Broadcast real-time event to all connected clients
    emitIncidentEvent('incident:created', incident);

    sendSuccess(res, 201, incident, 'Incident reported');
  } catch (err) { next(err); }
};

const updateIncident = async (req, res, next) => {
  try {
    const incident = await incidentsService.updateIncident(req.params.id, req.body, req.user);

    // Determine which socket event to emit based on new status
    const eventMap = {
      Assigned:     'incident:assigned',
      'In Progress': 'incident:updated',
      Resolved:     'incident:resolved',
      Closed:       'incident:updated',
    };
    const event = eventMap[req.body.status] || 'incident:updated';
    emitIncidentEvent(event, incident);

    sendSuccess(res, 200, incident, 'Incident updated');
  } catch (err) { next(err); }
};

const deleteIncident = async (req, res, next) => {
  try {
    await incidentsService.deleteIncident(req.params.id);
    sendSuccess(res, 200, null, 'Incident deleted');
  } catch (err) { next(err); }
};

module.exports = { getAllIncidents, getIncidentById, createIncident, updateIncident, deleteIncident };
