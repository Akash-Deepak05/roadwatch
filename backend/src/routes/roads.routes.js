const router = require('express').Router();
const roadsController = require('../controllers/roads.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const { authorize }   = require('../middleware/authorize.middleware');
const { validate }    = require('../middleware/validate.middleware');
const { createRoadValidators, updateRoadValidators } = require('../validators/road.validators');

// All road routes require authentication
router.use(verifyToken);

router.get('/',    roadsController.getAllRoads);
router.get('/:id', roadsController.getRoadById);

// Only Admin can create/update/delete roads
router.post('/',    authorize('Admin'), createRoadValidators, validate, roadsController.createRoad);
router.put('/:id',  authorize('Admin'), updateRoadValidators, validate, roadsController.updateRoad);
router.delete('/:id', authorize('Admin'), roadsController.deleteRoad);

module.exports = router;
