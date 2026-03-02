const express = require('express');
const crypto = require('crypto');
const Ticket = require('../models/Ticket');
const Event = require('../models/Event');
const User = require('../models/User');
const { sendTicketEmail } = require('../services/email');

const router = express.Router();

router.post('/paystack', async (req, res) => {
  try {
    const hash = crypto.createHmac('sha512', process.env.PAYSTACK_SECRET_KEY)
      .update(JSON.stringify(req.body))
      .digest('hex');

    if (hash !== req.headers['x-paystack-signature']) {
      return res.status(401).json({ message: 'Invalid signature' });
    }

    const { event, data } = req.body;

    if (event === 'charge.success') {
      const ticket = await Ticket.findOne({ paymentReference: data.reference });
      if (ticket) {
        ticket.paymentStatus = 'paid';
        ticket.status = 'confirmed';
        await ticket.save();

        const user = await User.findById(ticket.user);
        const eventData = await Event.findById(ticket.event);
        await sendTicketEmail(user, eventData, ticket);
      }
    }

    res.status(200).json({ received: true });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
