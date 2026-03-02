const express = require('express');
const Event = require('../models/Event');
const Ticket = require('../models/Ticket');
const Waitlist = require('../models/Waitlist');
const { protect, authorize } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');
const { createNotification } = require('../services/notification');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { 
      category, date, city, state, search, tags, 
      minPrice, maxPrice, type, page = 1, limit = 20,
      sortBy = 'date', order = 'asc'
    } = req.query;
    
    const filter = { status: 'published' };
    if (category) filter.category = category;
    if (city) filter['location.city'] = new RegExp(city, 'i');
    if (state) filter['location.state'] = new RegExp(state, 'i');
    if (type) filter['location.type'] = type;
    if (tags) filter.tags = { $in: tags.split(',') };
    
    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      filter.date = { $gte: startDate, $lt: endDate };
    }
    
    if (search) {
      filter.$text = { $search: search };
    }
    
    const sortOptions = {};
    sortOptions[sortBy] = order === 'desc' ? -1 : 1;
    
    const skip = (page - 1) * limit;
    const events = await Event.find(filter)
      .populate('organizer', 'name profile.avatar organizerProfile')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Event.countDocuments(filter);
    
    res.json({
      events,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.get('/featured', async (req, res) => {
  try {
    const events = await Event.find({ 
      status: 'published',
      date: { $gte: new Date() }
    })
    .sort({ 'analytics.views': -1, 'analytics.ticketsSold': -1 })
    .limit(10)
    .populate('organizer', 'name profile.avatar organizerProfile');
    
    res.json(events);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.get('/trending', async (req, res) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const events = await Event.find({
      status: 'published',
      date: { $gte: new Date() },
      createdAt: { $gte: sevenDaysAgo }
    })
    .sort({ 'analytics.views': -1, 'analytics.shares': -1 })
    .limit(10)
    .populate('organizer', 'name profile.avatar');
    
    res.json(events);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.get('/my-events', protect, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const filter = { organizer: req.user._id };
    if (status) filter.status = status;
    
    const skip = (page - 1) * limit;
    const events = await Event.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Event.countDocuments(filter);
    
    res.json({
      events,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('organizer', 'name email profile organizerProfile')
      .populate('coOrganizers', 'name profile.avatar');
    
    if (!event) return res.status(404).json({ message: 'Event not found' });
    
    event.analytics.views += 1;
    await event.save();
    
    res.json(event);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.post('/', protect, authorize('organizer', 'admin'), uploadImage.single('coverImage'), async (req, res) => {
  try {
    const eventData = { ...req.body, organizer: req.user._id };
    if (req.file) eventData.media = { coverImage: req.file.path };
    
    const event = await Event.create(eventData);
    
    req.user.stats.eventsOrganized += 1;
    await req.user.save();
    
    res.status(201).json(event);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.put('/:id', protect, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    
    if (event.organizer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    Object.assign(event, req.body, { updatedAt: Date.now() });
    await event.save();
    
    if (event.status === 'published' && req.body.status === 'published') {
      const tickets = await Ticket.find({ event: event._id, status: 'confirmed' });
      for (const ticket of tickets) {
        await createNotification({
          user: ticket.user,
          type: 'event_updated',
          title: 'Event Updated',
          message: `${event.title} has been updated`,
          relatedEvent: event._id
        });
      }
    }
    
    res.json(event);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete('/:id', protect, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    
    if (event.organizer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    await event.deleteOne();
    res.json({ message: 'Event deleted' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.post('/:id/publish', protect, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    
    if (event.organizer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    event.status = 'published';
    event.publishedAt = new Date();
    await event.save();
    
    res.json(event);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.get('/:id/analytics', protect, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    
    if (event.organizer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    const tickets = await Ticket.find({ event: req.params.id });
    const checkedIn = tickets.filter(t => t.status === 'checked-in').length;
    const revenue = tickets.filter(t => t.paymentStatus === 'paid').reduce((sum, t) => sum + t.amount, 0);
    
    res.json({
      ...event.analytics,
      totalTickets: tickets.length,
      checkedIn,
      revenue,
      conversionRate: event.analytics.views > 0 ? (tickets.length / event.analytics.views * 100).toFixed(2) : 0
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
