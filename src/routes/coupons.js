const express = require('express');
const Coupon = require('../models/Coupon');
const { authenticate, authorize } = require('../middleware/auth');
const router = express.Router();

router.post('/', authenticate, authorize(['organizer', 'admin']), async (req, res, next) => {
  try {
    const coupon = await Coupon.create(req.body);
    res.status(201).json(coupon);
  } catch (err) {
    next(err);
  }
});

router.post('/validate', authenticate, async (req, res, next) => {
  try {
    const { code, eventId } = req.body;
    
    const coupon = await Coupon.findOne({
      code: code.toUpperCase(),
      $or: [{ event: eventId }, { event: null }],
      isActive: true,
      validFrom: { $lte: new Date() },
      validUntil: { $gte: new Date() }
    });

    if (!coupon) {
      return res.status(404).json({ error: 'Invalid or expired coupon' });
    }

    if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) {
      return res.status(400).json({ error: 'Coupon usage limit reached' });
    }

    res.json({
      valid: true,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
