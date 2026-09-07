const router = require('express').Router();
const maintenanceController = require('../controllers/maintenance.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const { authorize }   = require('../middleware/authorize.middleware');

router.use(verifyToken);

router.get('/',    maintenanceController.getAllMaintenance);
router.get('/:id', maintenanceController.getMaintenanceById);
router.post('/',   authorize('Admin'), maintenanceController.createMaintenance);
router.put('/:id', authorize('Admin', 'Engineer'), maintenanceController.updateMaintenance);

module.exports = router;
