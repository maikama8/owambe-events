const express = require('express');
const Review = require('../models/Review');
const Event = require('../models/Event');
const Ticket = require('../models/Ticket');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { createNotification } = require('../services/notification');

const router = express.Router();

router.post('/', protect, async (req, res) => {
  try {
    const { eventId, rating, title, comment, categories, images } = req.body;
    
    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    
    const ticket = await Ticket.findOne({ 
      event: eventId, 
      user: req.user._id,
      status: 'checked-in'
    });
    
    if (!ticket) {
      return res.status(403).json({ message: 'You must attend the event to leave a review' });
    }
    
    const existingReview = await Review.findOne({ event: eventId, user: req.user._id });
    if (existingReview) {
      return res.status(400).json({ message: 'You have already reviewed this event' });
    }
    
    const review = await Review.create({
      event: eventId,
      user: req.user._id,
      organizer: event.organizer,
      rating,
      title,
      comment,
      categories,
      images
    });
    
    const reviews = await Review.find({ organizer: event.organizer, status: 'approved' });
    const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
    
    await User.findByIdAndUpdate(event.organizer, {
      'organizerProfile.rating': avgRating.toFixed(1)
    });
    
    await createNotification({
      user: event.organizer,
      type: 'review_received',
      title: 'New Review',
      message: `${req.user.name} left a review for ${event.title}`,
      relatedEvent: eventId
    });
    
    res.status(201).json(review);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.get('/event/:eventId', async (req, res) => {
  try {
    const { page = 1, limit = 10, sortBy = 'createdAt', order = 'desc' } = req.query;
    
    const filter = { event: req.params.eventId, status: 'approved' };
    const sortOptions = {};
    sortOptions[sortBy] = order === 'desc' ? -1 : 1;
    
    const skip = (page - 1) * limit;
    const reviews = await Review.find(filter)
      .populate('user', 'name profile.avatar')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Review.countDocuments(filter);
    const avgRating = await Review.aggregate([
      { $match: filter },
      { $group: { _id: null, avg: { $avg: '$rating' } } }
    ]);
    
    res.json({
      reviews,
      avgRating: avgRating[0]?.avg || 0,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.post('/:reviewId/helpful', protect, async (req, res) => {
  try {
    const review = await Review.findById(req.params.reviewId);
    if (!review) return res.status(404).json({ message: 'Review not found' });
    
    const alreadyMarked = review.helpfulBy.includes(req.user._id);
    
    if (alreadyMarked) {
      review.helpfulBy = review.helpfulBy.filter(id => id.toString() !== req.user._id.toString());
      review.helpful -= 1;
    } else {
      review.helpfulBy.push(req.user._id);
      review.helpful += 1;
    }
    
    await review.save();
    res.json({ helpful: review.helpful, marked: !alreadyMarked });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.post('/:reviewId/respond', protect, async (req, res) => {
  try {
    const review = await Review.findById(req.params.reviewId).populate('event');
    if (!review) return res.status(404).json({ message: 'Review not found' });
    
    if (review.event.organizer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    review.response = {
      text: req.body.text,
      respondedAt: new Date(),
      respondedBy: req.user._id
    };
    
    await review.save();
    
    await createNotification({
      user: review.user,
      type: 'review_response',
      title: 'Organizer Responded',
      message: `The organizer responded to your review`,
      relatedEvent: review.event._id
    });
    
    res.json(review);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
