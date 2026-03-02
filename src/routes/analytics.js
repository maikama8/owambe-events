const express = require('express');
const Event = require('../models/Event');
const Ticket = require('../models/Ticket');
const Transaction = require('../models/Transaction');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/dashboard', protect, authorize('organizer', 'admin'), async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const filter = { organizer: req.user._id };
    
    if (startDate && endDate) {
      filter.createdAt = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }
    
    const events = await Event.find(filter);
    const eventIds = events.map(e => e._id);
    
    const tickets = await Ticket.find({ event: { $in: eventIds } });
    const transactions = await Transaction.find({ 
      event: { $in: eventIds },
      type: 'ticket_purchase',
      status: 'completed'
    });
    
    const totalRevenue = transactions.reduce((sum, t) => sum + t.amount, 0);
    const totalTicketsSold = tickets.filter(t => t.paymentStatus === 'paid').length;
    const totalEvents = events.length;
    const upcomingEvents = events.filter(e => new Date(e.date) > new Date() && e.status === 'published').length;
    
    const revenueByMonth = await Transaction.aggregate([
      { $match: { event: { $in: eventIds }, type: 'ticket_purchase', status: 'completed' } },
      { $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
        revenue: { $sum: '$amount' },
        count: { $sum: 1 }
      }},
      { $sort: { _id: 1 } }
    ]);
    
    const topEvents = await Ticket.aggregate([
      { $match: { event: { $in: eventIds }, paymentStatus: 'paid' } },
      { $group: { _id: '$event', ticketsSold: { $sum: 1 }, revenue: { $sum: '$amount' } } },
      { $sort: { revenue: -1 } },
      { $limit: 5 }
    ]);
    
    const populatedTopEvents = await Event.populate(topEvents, { path: '_id', select: 'title date' });
    
    res.json({
      summary: {
        totalRevenue,
        totalTicketsSold,
        totalEvents,
        upcomingEvents
      },
      revenueByMonth,
      topEvents: populatedTopEvents
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.get('/event/:eventId', protect, async (req, res) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    
    if (event.organizer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    const tickets = await Ticket.find({ event: req.params.eventId });
    const transactions = await Transaction.find({ 
      event: req.params.eventId,
      type: 'ticket_purchase'
    });
    
    const totalTickets = tickets.length;
    const confirmedTickets = tickets.filter(t => t.status === 'confirmed').length;
    const checkedInTickets = tickets.filter(t => t.status === 'checked-in').length;
    const cancelledTickets = tickets.filter(t => t.status === 'cancelled').length;
    
    const revenue = transactions.filter(t => t.status === 'completed').reduce((sum, t) => sum + t.amount, 0);
    const pendingRevenue = transactions.filter(t => t.status === 'pending').reduce((sum, t) => sum + t.amount, 0);
    
    const salesByTier = await Ticket.aggregate([
      { $match: { event: event._id, paymentStatus: 'paid' } },
      { $group: { _id: '$tierName', count: { $sum: 1 }, revenue: { $sum: '$amount' } } }
    ]);
    
    const salesOverTime = await Ticket.aggregate([
      { $match: { event: event._id, paymentStatus: 'paid' } },
      { $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        count: { $sum: 1 },
        revenue: { $sum: '$amount' }
      }},
      { $sort: { _id: 1 } }
    ]);
    
    res.json({
      summary: {
        totalTickets,
        confirmedTickets,
        checkedInTickets,
        cancelledTickets,
        revenue,
        pendingRevenue,
        views: event.analytics.views,
        shares: event.analytics.shares,
        conversionRate: event.analytics.views > 0 ? ((totalTickets / event.analytics.views) * 100).toFixed(2) : 0
      },
      salesByTier,
      salesOverTime
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
