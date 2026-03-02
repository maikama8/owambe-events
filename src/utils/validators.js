const Joi = require('joi');

const schemas = {
  register: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    role: Joi.string().valid('user', 'organizer')
  }),

  createEvent: Joi.object({
    title: Joi.string().min(3).max(200).required(),
    description: Joi.string().min(10).required(),
    category: Joi.string().valid('wedding', 'tech', 'music', 'sports', 'business').required(),
    startDate: Joi.date().iso().min('now').required(),
    endDate: Joi.date().iso().min(Joi.ref('startDate')).required(),
    location: Joi.object({
      address: Joi.string().required(),
      city: Joi.string().required(),
      coordinates: Joi.array().items(Joi.number()).length(2)
    }).required(),
    capacity: Joi.number().integer().min(1).required(),
    price: Joi.number().min(0).required()
  }),

  bookTicket: Joi.object({
    eventId: Joi.string().required(),
    quantity: Joi.number().integer().min(1).max(10).required(),
    paymentMethod: Joi.string().valid('paystack', 'stripe').required()
  })
};

const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schemas[schema].validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    next();
  };
};

module.exports = { schemas, validate };
