const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  
  type: { 
    type: String, 
    enum: [
      'ticket_purchased', 'ticket_confirmed', 'event_reminder', 'event_updated', 
      'event_cancelled', 'payment_received', 'review_received', 'ticket_transferred',
      'refund_processed', 'event_starting_soon', 'new_follower', 'event_published'
    ],
    required: true
  },
  
  title: { type: String, required: true },
  message: { type: String, required: true },
  
  relatedEvent: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
  relatedTicket: { type: mongoose.Schema.Types.ObjectId, ref: 'Ticket' },
  relatedUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  
  actionUrl: String,
  
  channels: {
    inApp: { type: Boolean, default: true },
    email: { type: Boolean, default: false },
    sms: { type: Boolean, default: false },
    push: { type: Boolean, default: false }
  },
  
  read: { type: Boolean, default: false },
  readAt: Date,
  
  metadata: mongoose.Schema.Types.Mixed,
  
  createdAt: { type: Date, default: Date.now, index: true }
});

notificationSchema.index({ user: 1, read: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
