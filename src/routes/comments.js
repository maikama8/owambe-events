const express = require('express');
const Comment = require('../models/Comment');
const { authenticate } = require('../middleware/auth');
const router = express.Router();

router.post('/', authenticate, async (req, res, next) => {
  try {
    const { eventId, content, parentCommentId } = req.body;
    
    const comment = await Comment.create({
      event: eventId,
      user: req.user.id,
      content,
      parentComment: parentCommentId
    });

    await comment.populate('user', 'name email');
    res.status(201).json(comment);
  } catch (err) {
    next(err);
  }
});

router.get('/event/:eventId', async (req, res, next) => {
  try {
    const comments = await Comment.find({
      event: req.params.eventId,
      parentComment: null
    })
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(50);

    res.json(comments);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/like', authenticate, async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ error: 'Comment not found' });

    const liked = comment.likes.includes(req.user.id);
    
    if (liked) {
      comment.likes = comment.likes.filter(id => id.toString() !== req.user.id);
    } else {
      comment.likes.push(req.user.id);
    }

    await comment.save();
    res.json({ likes: comment.likes.length, liked: !liked });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
