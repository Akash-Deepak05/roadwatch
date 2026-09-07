const router = require('express').Router();
const inspectionsController = require('../controllers/inspections.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const { authorize }   = require('../middleware/authorize.middleware');
const { upload }      = require('../middleware/upload.middleware');

router.use(verifyToken);

router.get('/',    inspectionsController.getAllInspections);
router.get('/:id', inspectionsController.getInspectionById);
router.post('/',   authorize('Admin', 'Inspector'), upload.array('images', 5), inspectionsController.createInspection);
router.put('/:id', authorize('Admin', 'Inspector'), inspectionsController.updateInspection);

module.exports = router;
