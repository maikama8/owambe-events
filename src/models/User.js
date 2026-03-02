const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, index: true },
  password: { type: String, required: true },
  
  role: { 
    type: String, 
    enum: ['user', 'organizer', 'admin', 'moderator'], 
    default: 'user',
    index: true
  },
  
  profile: {
    avatar: String,
    bio: String,
    phone: String,
    dateOfBirth: Date,
    gender: { type: String, enum: ['male', 'female', 'other', 'prefer_not_to_say'] },
    address: {
      street: String,
      city: String,
      state: String,
      country: String,
      zipCode: String
    },
    socialLinks: {
      twitter: String,
      linkedin: String,
      instagram: String,
      website: String
    }
  },
  
  preferences: {
    emailNotifications: { type: Boolean, default: true },
    smsNotifications: { type: Boolean, default: false },
    marketingEmails: { type: Boolean, default: true },
    favoriteCategories: [String],
    language: { type: String, default: 'en' },
    currency: { type: String, default: 'NGN' }
  },
  
  organizerProfile: {
    companyName: String,
    companyLogo: String,
    description: String,
    website: String,
    verified: { type: Boolean, default: false },
    verifiedAt: Date,
    rating: { type: Number, default: 0 },
    totalEvents: { type: Number, default: 0 },
    totalRevenue: { type: Number, default: 0 }
  },
  
  wallet: {
    balance: { type: Number, default: 0 },
    currency: { type: String, default: 'NGN' },
    bankDetails: {
      bankName: String,
      accountNumber: String,
      accountName: String
    }
  },
  
  verification: {
    emailVerified: { type: Boolean, default: false },
    emailVerificationToken: String,
    phoneVerified: { type: Boolean, default: false },
    identityVerified: { type: Boolean, default: false },
    identityDocument: String
  },
  
  security: {
    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorSecret: String,
    passwordResetToken: String,
    passwordResetExpires: Date,
    lastLogin: Date,
    loginAttempts: { type: Number, default: 0 },
    lockUntil: Date
  },
  
  stats: {
    eventsAttended: { type: Number, default: 0 },
    eventsOrganized: { type: Number, default: 0 },
    totalSpent: { type: Number, default: 0 },
    totalEarned: { type: Number, default: 0 }
  },
  
  isActive: { type: Boolean, default: true },
  isBanned: { type: Boolean, default: false },
  banReason: String,
  
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.isLocked = function() {
  return !!(this.security.lockUntil && this.security.lockUntil > Date.now());
};

module.exports = mongoose.model('User', userSchema);
