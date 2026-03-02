const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema({
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  
  ticketNumber: { type: String, required: true, unique: true, index: true },
  qrCode: { type: String },
  
  tierName: { type: String, required: true },
  quantity: { type: Number, default: 1 },
  
  status: { 
    type: String, 
    enum: ['pending', 'confirmed', 'cancelled', 'checked-in', 'refunded', 'transferred'], 
    default: 'pending',
    index: true
  },
  
  paymentStatus: { 
    type: String, 
    enum: ['pending', 'paid', 'failed', 'refunded', 'partially_refunded'], 
    default: 'pending',
    index: true
  },
  paymentReference: { type: String, index: true },
  paymentMethod: { type: String, enum: ['paystack', 'stripe', 'bank_transfer', 'free'] },
  
  amount: { type: Number, default: 0 },
  fees: { type: Number, default: 0 },
  totalAmount: { type: Number, default: 0 },
  
  attendeeInfo: {
    name: String,
    email: String,
    phone: String,
    customFields: mongoose.Schema.Types.Mixed
  },
  
  checkIn: {
    checkedInAt: Date,
    checkedInBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    location: String
  },
  
  transfer: {
    transferredTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    transferredAt: Date,
    transferredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  
  refund: {
    refundedAt: Date,
    refundAmount: Number,
    refundReason: String,
    refundReference: String
  },
  
  metadata: mongoose.Schema.Types.Mixed,
  
  createdAt: { type: Date, default: Date.now, index: true },
  updatedAt: { type: Date, default: Date.now }
});

ticketSchema.index({ event: 1, status: 1 });
ticketSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Ticket', ticketSchema);
