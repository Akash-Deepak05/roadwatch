const { body } = require('express-validator');

const createRoadValidators = [
  body('name').trim().notEmpty().withMessage('Road name is required'),
  body('location').trim().notEmpty().withMessage('Location is required'),
  body('city').trim().notEmpty().withMessage('City is required'),
  body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude required'),
  body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude required'),
  body('roadType')
    .isIn(['Highway', 'City Road', 'Rural', 'Bridge', 'Expressway'])
    .withMessage('Invalid road type'),
  body('condition')
    .optional()
    .isIn(['Excellent', 'Good', 'Fair', 'Poor', 'Critical'])
    .withMessage('Invalid condition'),
];

const updateRoadValidators = [
  body('condition').optional().isIn(['Excellent', 'Good', 'Fair', 'Poor', 'Critical']),
  body('status').optional().isIn(['Active', 'Under Maintenance', 'Closed']),
  body('latitude').optional().isFloat({ min: -90, max: 90 }),
  body('longitude').optional().isFloat({ min: -180, max: 180 }),
];

module.exports = { createRoadValidators, updateRoadValidators };
