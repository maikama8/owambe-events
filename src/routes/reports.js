const express = require('express');
const { authenticate, authorize } = require('../middleware/auth');
const { reportQueue } = require('../config/queue');
const router = express.Router();

router.post('/event/:eventId', authenticate, authorize(['organizer', 'admin']), async (req, res, next) => {
  try {
    const { type, format } = req.body;
    
    await reportQueue.add({
      eventId: req.params.eventId,
      type,
      format: format || 'pdf',
      email: req.user.email
    });

    res.json({ message: 'Report generation started. You will receive it via email.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
