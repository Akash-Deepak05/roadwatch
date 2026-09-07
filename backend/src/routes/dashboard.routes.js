const router = require('express').Router();
const dashboardController = require('../controllers/dashboard.controller');
const { verifyToken } = require('../middleware/auth.middleware');

router.use(verifyToken);
router.get('/statistics', dashboardController.getStatistics);

module.exports = router;
