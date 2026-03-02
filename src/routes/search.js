const express = require('express');
const Event = require('../models/Event');
const cacheMiddleware = require('../middleware/cache');
const router = express.Router();

router.get('/', cacheMiddleware(600), async (req, res, next) => {
  try {
    const { q, category, city, minPrice, maxPrice, startDate, endDate } = req.query;
    
    const query = { isPublished: true };

    if (q) {
      query.$text = { $search: q };
    }

    if (category) {
      query.category = category;
    }

    if (city) {
      query['location.city'] = new RegExp(city, 'i');
    }

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = parseFloat(minPrice);
      if (maxPrice) query.price.$lte = parseFloat(maxPrice);
    }

    if (startDate || endDate) {
      query.startDate = {};
      if (startDate) query.startDate.$gte = new Date(startDate);
      if (endDate) query.startDate.$lte = new Date(endDate);
    }

    const events = await Event.find(query)
      .sort(q ? { score: { $meta: 'textScore' } } : { startDate: 1 })
      .limit(50);

    res.json(events);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
