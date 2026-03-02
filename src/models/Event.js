const mongoose = require('mongoose');

const ticketTierSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  price: { type: Number, required: true },
  quantity: { type: Number, required: true },
  sold: { type: Number, default: 0 },
  salesStartDate: Date,
  salesEndDate: Date,
  perks: [String]
});

const sponsorSchema = new mongoose.Schema({
  name: { type: String, required: true },
  logo: String,
  website: String,
  tier: { type: String, enum: ['platinum', 'gold', 'silver', 'bronze'] }
});

const agendaItemSchema = new mongoose.Schema({
  time: { type: String, required: true },
  title: { type: String, required: true },
  description: String,
  speaker: String,
  duration: Number
});

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true, index: true },
  slug: { type: String, unique: true, index: true },
  description: { type: String, required: true },
  shortDescription: { type: String, maxlength: 200 },
  category: { 
    type: String, 
    enum: ['wedding', 'tech', 'conference', 'meetup', 'concert', 'workshop', 'seminar', 'other'], 
    required: true,
    index: true
  },
  tags: [{ type: String, index: true }],
  organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  coOrganizers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  
  date: { type: Date, required: true, index: true },
  endDate: { type: Date },
  timezone: { type: String, default: 'Africa/Lagos' },
  
  location: {
    type: { type: String, enum: ['physical', 'virtual', 'hybrid'], default: 'physical' },
    venue: String,
    address: String,
    city: String,
    state: String,
    country: { type: String, default: 'Nigeria' },
    coordinates: {
      lat: Number,
      lng: Number
    },
    virtualLink: String,
    virtualPlatform: String
  },
  
  capacity: { type: Number, default: 0 },
  ticketTiers: [ticketTierSchema],
  isFree: { type: Boolean, default: true },
  
  status: { 
    type: String, 
    enum: ['draft', 'published', 'cancelled', 'completed', 'postponed'], 
    default: 'draft',
    index: true
  },
  
  media: {
    coverImage: String,
    gallery: [String],
    video: String
  },
  
  agenda: [agendaItemSchema],
  sponsors: [sponsorSchema],
  
  settings: {
    requireApproval: { type: Boolean, default: false },
    allowWaitlist: { type: Boolean, default: true },
    showAttendeesCount: { type: Boolean, default: true },
    allowGuestRegistration: { type: Boolean, default: false },
    maxTicketsPerUser: { type: Number, default: 5 },
    refundPolicy: String,
    customFields: [{
      name: String,
      type: { type: String, enum: ['text', 'number', 'select', 'checkbox'] },
      required: Boolean,
      options: [String]
    }]
  },
  
  analytics: {
    views: { type: Number, default: 0 },
    shares: { type: Number, default: 0 },
    ticketsSold: { type: Number, default: 0 },
    revenue: { type: Number, default: 0 }
  },
  
  seo: {
    metaTitle: String,
    metaDescription: String,
    keywords: [String]
  },
  
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  publishedAt: Date
});

eventSchema.index({ title: 'text', description: 'text', tags: 'text' });
eventSchema.index({ date: 1, status: 1 });
eventSchema.index({ 'location.city': 1, 'location.state': 1 });

eventSchema.pre('save', function(next) {
  if (!this.slug) {
    this.slug = this.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now();
  }
  next();
});

module.exports = mongoose.model('Event', eventSchema);
