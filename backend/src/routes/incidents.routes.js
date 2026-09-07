const router = require('express').Router();
const incidentsController = require('../controllers/incidents.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const { authorize }   = require('../middleware/authorize.middleware');
const { validate }    = require('../middleware/validate.middleware');
const { upload }      = require('../middleware/upload.middleware');
const { createIncidentValidators, updateIncidentValidators } = require('../validators/incident.validators');

router.use(verifyToken);

// Any authenticated user can view incidents (service enforces role-level filtering)
router.get('/',    incidentsController.getAllIncidents);
router.get('/:id', incidentsController.getIncidentById);

// Inspectors and above can create incidents
router.post(
  '/',
  authorize('Admin', 'Inspector', 'Engineer'),
  upload.single('image'),
  createIncidentValidators,
  validate,
  incidentsController.createIncident
);

// Engineer, Inspector (own), Admin can update
router.put('/:id',
  authorize('Admin', 'Engineer', 'Inspector'),
  updateIncidentValidators,
  validate,
  incidentsController.updateIncident
);

// Admin only delete
router.delete('/:id', authorize('Admin'), incidentsController.deleteIncident);

module.exports = router;
