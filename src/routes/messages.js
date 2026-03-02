const express = require('express');
const Message = require('../models/Message');
const { authenticate } = require('../middleware/auth');
const { getIO } = require('../config/socket');
const router = express.Router();

router.post('/', authenticate, async (req, res, next) => {
  try {
    const { eventId, recipientId, content } = req.body;
    
    const message = await Message.create({
      event: eventId,
      sender: req.user.id,
      recipient: recipientId,
      content
    });

    await message.populate(['sender', 'recipient']);

    const io = getIO();
    io.to(`user:${recipientId}`).emit('new_message', message);

    res.status(201).json(message);
  } catch (err) {
    next(err);
  }
});

router.get('/inbox', authenticate, async (req, res, next) => {
  try {
    const messages = await Message.find({ recipient: req.user.id })
      .populate('sender', 'name email')
      .sort({ createdAt: -1 })
      .limit(50);

    res.json(messages);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/read', authenticate, async (req, res, next) => {
  try {
    const message = await Message.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user.id },
      { isRead: true },
      { new: true }
    );

    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    res.json(message);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
