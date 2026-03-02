const mongoose = require('mongoose');

const waitlistSchema = new mongoose.Schema({
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  
  tierName: String,
  position: Number,
  
  status: { 
    type: String, 
    enum: ['waiting', 'notified', 'converted', 'expired'],
    default: 'waiting',
    index: true
  },
  
  notifiedAt: Date,
  expiresAt: Date,
  
  createdAt: { type: Date, default: Date.now }
});

waitlistSchema.index({ event: 1, user: 1 }, { unique: true });
waitlistSchema.index({ event: 1, status: 1, createdAt: 1 });

module.exports = mongoose.model('Waitlist', waitlistSchema);
