const router = require('express').Router();
const usersController = require('../controllers/users.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const { authorize }   = require('../middleware/authorize.middleware');

router.use(verifyToken);
router.use(authorize('Admin')); // All user management routes are Admin-only

router.get('/',    usersController.getAllUsers);
router.get('/:id', usersController.getUserById);
router.put('/:id', usersController.updateUser);
router.patch('/:id/deactivate', usersController.deactivateUser);

module.exports = router;
