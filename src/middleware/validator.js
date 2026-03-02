const { body, param, query, validationResult } = require('express-validator');

exports.validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

exports.eventValidation = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('category').isIn(['wedding', 'tech', 'conference', 'meetup', 'concert', 'workshop', 'seminar', 'other']),
  body('date').isISO8601().withMessage('Valid date is required'),
  body('location.venue').trim().notEmpty().withMessage('Venue is required')
];

exports.ticketBookingValidation = [
  body('eventId').isMongoId().withMessage('Valid event ID is required'),
  body('tierName').trim().notEmpty().withMessage('Ticket tier is required'),
  body('quantity').optional().isInt({ min: 1, max: 10 }).withMessage('Quantity must be between 1 and 10')
];

exports.reviewValidation = [
  body('eventId').isMongoId().withMessage('Valid event ID is required'),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('comment').trim().notEmpty().withMessage('Comment is required')
];
