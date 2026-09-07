const { body } = require('express-validator');

const createIncidentValidators = [
  body('roadId').isMongoId().withMessage('Valid road ID is required'),
  body('type')
    .isIn(['Pothole', 'Crack', 'Flooding', 'Damaged Sign', 'Broken Streetlight', 'Road Debris', 'Other'])
    .withMessage('Invalid incident type'),
  body('severity')
    .isIn(['Low', 'Medium', 'High', 'Critical'])
    .withMessage('Invalid severity'),
  body('description')
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters'),
  body('latitude').optional().isFloat({ min: -90, max: 90 }),
  body('longitude').optional().isFloat({ min: -180, max: 180 }),
];

const updateIncidentValidators = [
  body('status')
    .optional()
    .isIn(['Reported', 'Assigned', 'In Progress', 'Resolved', 'Closed'])
    .withMessage('Invalid status'),
  body('severity').optional().isIn(['Low', 'Medium', 'High', 'Critical']),
  body('assignedTo').optional().isMongoId().withMessage('Valid user ID required for assignment'),
  body('statusNote').optional().isString().isLength({ max: 500 }),
];

module.exports = { createIncidentValidators, updateIncidentValidators };
