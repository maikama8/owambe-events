const express = require('express');
const QRCode = require('qrcode');
const Ticket = require('../models/Ticket');
const Event = require('../models/Event');
const Transaction = require('../models/Transaction');
const Waitlist = require('../models/Waitlist');
const { protect } = require('../middleware/auth');
const { initiatePayment } = require('../services/paystack');
const { sendTicketEmail } = require('../services/email');
const { createNotification } = require('../services/notification');

const router = express.Router();

router.post('/book', protect, async (req, res) => {
  try {
    const { eventId, tierName, quantity = 1, attendeeInfo } = req.body;
    
    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    if (event.status !== 'published') return res.status(400).json({ message: 'Event not available' });
    
    const tier = event.ticketTiers.find(t => t.name === tierName);
    if (!tier) return res.status(404).json({ message: 'Ticket tier not found' });
    
    if (tier.sold + quantity > tier.quantity) {
      if (event.settings.allowWaitlist) {
        await Waitlist.create({ event: eventId, user: req.user._id, tierName });
        return res.status(200).json({ message: 'Added to waitlist', waitlist: true });
      }
      return res.status(400).json({ message: 'Tickets sold out' });
    }
    
    const userTickets = await Ticket.countDocuments({ event: eventId, user: req.user._id });
    if (userTickets + quantity > event.settings.maxTicketsPerUser) {
      return res.status(400).json({ message: `Maximum ${event.settings.maxTicketsPerUser} tickets per user` });
    }
    
    const tickets = [];
    for (let i = 0; i < quantity; i++) {
      const ticketNumber = `TKT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const qrCode = await QRCode.toDataURL(ticketNumber);
      
      const platformFee = tier.price * 0.025;
      const totalAmount = tier.price + platformFee;
      
      const ticket = await Ticket.create({
        event: eventId,
        user: req.user._id,
        ticketNumber,
        qrCode,
        tierName,
        amount: tier.price,
        fees: platformFee,
        totalAmount,
        status: event.isFree ? 'confirmed' : 'pending',
        paymentStatus: event.isFree ? 'paid' : 'pending',
        attendeeInfo: attendeeInfo || { name: req.user.name, email: req.user.email }
      });
      
      tickets.push(ticket);
    }
    
    if (!event.isFree) {
      const totalAmount = tickets.reduce((sum, t) => sum + t.totalAmount, 0);
      const payment = await initiatePayment(tickets[0], req.user, event, totalAmount);
      
      await Transaction.create({
        user: req.user._id,
        event: eventId,
        ticket: tickets[0]._id,
        type: 'ticket_purchase',
        amount: totalAmount,
        status: 'pending',
        paymentGateway: 'paystack',
        paymentReference: payment.reference
      });
      
      return res.json({ tickets, paymentUrl: payment.authorization_url });
    }
    
    tier.sold += quantity;
    event.analytics.ticketsSold += quantity;
    await event.save();
    
    for (const ticket of tickets) {
      await sendTicketEmail(req.user, event, ticket);
    }
    
    await createNotification({
      user: req.user._id,
      type: 'ticket_confirmed',
      title: 'Ticket Confirmed',
      message: `Your ticket for ${event.title} is confirmed`,
      relatedEvent: eventId,
      relatedTicket: tickets[0]._id
    });
    
    res.status(201).json(tickets);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.get('/my-tickets', protect, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = { user: req.user._id };
    if (status) filter.status = status;
    
    const skip = (page - 1) * limit;
    const tickets = await Ticket.find(filter)
      .populate('event')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Ticket.countDocuments(filter);
    
    res.json({
      tickets,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) }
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
    
    const { status, search, page = 1, limit = 50 } = req.query;
    const filter = { event: req.params.eventId };
    if (status) filter.status = status;
    
    const skip = (page - 1) * limit;
    const tickets = await Ticket.find(filter)
      .populate('user', 'name email profile.phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Ticket.countDocuments(filter);
    
    res.json({
      tickets,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.get('/:ticketNumber', protect, async (req, res) => {
  try {
    const ticket = await Ticket.findOne({ ticketNumber: req.params.ticketNumber })
      .populate('event')
      .populate('user', 'name email profile');
    
    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
    
    if (ticket.user._id.toString() !== req.user._id.toString() && 
        ticket.event.organizer.toString() !== req.user._id.toString() && 
        req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    res.json(ticket);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.post('/check-in/:ticketNumber', protect, async (req, res) => {
  try {
    const ticket = await Ticket.findOne({ ticketNumber: req.params.ticketNumber }).populate('event');
    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
    
    const event = ticket.event;
    if (event.organizer.toString() !== req.user._id.toString() && 
        !event.coOrganizers.some(co => co.toString() === req.user._id.toString()) &&
        req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    if (ticket.status === 'checked-in') {
      return res.status(400).json({ message: 'Ticket already checked in', ticket });
    }
    
    if (ticket.status === 'cancelled') {
      return res.status(400).json({ message: 'Ticket is cancelled' });
    }
    
    if (ticket.paymentStatus !== 'paid') {
      return res.status(400).json({ message: 'Payment not confirmed' });
    }
    
    ticket.status = 'checked-in';
    ticket.checkIn = {
      checkedInAt: new Date(),
      checkedInBy: req.user._id,
      location: req.body.location || event.location.venue
    };
    await ticket.save();
    
    res.json({ message: 'Check-in successful', ticket });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.post('/:ticketId/transfer', protect, async (req, res) => {
  try {
    const { recipientEmail } = req.body;
    const ticket = await Ticket.findById(req.params.ticketId).populate('event');
    
    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
    if (ticket.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    if (ticket.status === 'checked-in') {
      return res.status(400).json({ message: 'Cannot transfer checked-in ticket' });
    }
    
    const recipient = await require('../models/User').findOne({ email: recipientEmail });
    if (!recipient) return res.status(404).json({ message: 'Recipient not found' });
    
    ticket.transfer = {
      transferredTo: recipient._id,
      transferredAt: new Date(),
      transferredBy: req.user._id
    };
    ticket.user = recipient._id;
    ticket.status = 'transferred';
    await ticket.save();
    
    await createNotification({
      user: recipient._id,
      type: 'ticket_transferred',
      title: 'Ticket Transferred',
      message: `${req.user.name} transferred a ticket to you for ${ticket.event.title}`,
      relatedEvent: ticket.event._id,
      relatedTicket: ticket._id
    });
    
    res.json({ message: 'Ticket transferred successfully', ticket });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.post('/:ticketId/cancel', protect, async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.ticketId).populate('event');
    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
    
    if (ticket.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    if (ticket.status === 'checked-in') {
      return res.status(400).json({ message: 'Cannot cancel checked-in ticket' });
    }
    
    const event = ticket.event;
    const eventDate = new Date(event.date);
    const now = new Date();
    const hoursDiff = (eventDate - now) / (1000 * 60 * 60);
    
    if (hoursDiff < 24) {
      return res.status(400).json({ message: 'Cannot cancel within 24 hours of event' });
    }
    
    ticket.status = 'cancelled';
    await ticket.save();
    
    if (ticket.paymentStatus === 'paid') {
      const refundAmount = ticket.amount * 0.9;
      ticket.refund = {
        refundedAt: new Date(),
        refundAmount,
        refundReason: req.body.reason || 'User requested cancellation'
      };
      ticket.paymentStatus = 'refunded';
      await ticket.save();
      
      await Transaction.create({
        user: req.user._id,
        event: event._id,
        ticket: ticket._id,
        type: 'refund',
        amount: refundAmount,
        status: 'completed',
        description: 'Ticket cancellation refund'
      });
    }
    
    const tier = event.ticketTiers.find(t => t.name === ticket.tierName);
    if (tier) {
      tier.sold -= 1;
      await event.save();
      
      const waitlistEntry = await Waitlist.findOne({ 
        event: event._id, 
        tierName: ticket.tierName,
        status: 'waiting'
      }).sort({ createdAt: 1 });
      
      if (waitlistEntry) {
        waitlistEntry.status = 'notified';
        waitlistEntry.notifiedAt = new Date();
        await waitlistEntry.save();
        
        await createNotification({
          user: waitlistEntry.user,
          type: 'ticket_available',
          title: 'Ticket Available',
          message: `A ticket is now available for ${event.title}`,
          relatedEvent: event._id
        });
      }
    }
    
    res.json({ message: 'Ticket cancelled successfully', ticket });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
