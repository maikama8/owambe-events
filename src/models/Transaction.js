const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', index: true },
  ticket: { type: mongoose.Schema.Types.ObjectId, ref: 'Ticket', index: true },
  
  type: { 
    type: String, 
    enum: ['ticket_purchase', 'refund', 'payout', 'wallet_topup', 'wallet_withdrawal', 'fee'],
    required: true,
    index: true
  },
  
  amount: { type: Number, required: true },
  currency: { type: String, default: 'NGN' },
  
  status: { 
    type: String, 
    enum: ['pending', 'completed', 'failed', 'cancelled', 'processing'],
    default: 'pending',
    index: true
  },
  
  paymentGateway: { type: String, enum: ['paystack', 'stripe', 'bank_transfer', 'wallet'] },
  paymentReference: { type: String, index: true },
  
  description: String,
  
  fees: {
    platformFee: { type: Number, default: 0 },
    paymentGatewayFee: { type: Number, default: 0 },
    totalFees: { type: Number, default: 0 }
  },
  
  metadata: mongoose.Schema.Types.Mixed,
  
  createdAt: { type: Date, default: Date.now, index: true },
  completedAt: Date
});

transactionSchema.index({ user: 1, createdAt: -1 });
transactionSchema.index({ event: 1, type: 1 });

module.exports = mongoose.model('Transaction', transactionSchema);
