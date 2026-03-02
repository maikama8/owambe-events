const express = require('express');
const Favorite = require('../models/Favorite');
const { authenticate } = require('../middleware/auth');
const router = express.Router();

router.post('/', authenticate, async (req, res, next) => {
  try {
    const { eventId } = req.body;
    
    const existing = await Favorite.findOne({
      user: req.user.id,
      event: eventId
    });

    if (existing) {
      await existing.deleteOne();
      return res.json({ favorited: false });
    }

    await Favorite.create({
      user: req.user.id,
      event: eventId
    });

    res.json({ favorited: true });
  } catch (err) {
    next(err);
  }
});

router.get('/my-favorites', authenticate, async (req, res, next) => {
  try {
    const favorites = await Favorite.find({ user: req.user.id })
      .populate('event')
      .sort({ createdAt: -1 });

    res.json(favorites.map(f => f.event));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
