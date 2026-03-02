const crypto = require('crypto');

const generateTicketNumber = () => {
  return `TKT-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
};

const generateCouponCode = (length = 8) => {
  return crypto.randomBytes(length).toString('hex').toUpperCase().slice(0, length);
};

const calculateDiscount = (price, coupon) => {
  if (coupon.discountType === 'percentage') {
    return price * (coupon.discountValue / 100);
  }
  return Math.min(coupon.discountValue, price);
};

const formatCurrency = (amount, currency = 'NGN') => {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency
  }).format(amount);
};

const paginate = (page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  return { skip, limit: parseInt(limit) };
};

module.exports = {
  generateTicketNumber,
  generateCouponCode,
  calculateDiscount,
  formatCurrency,
  paginate
};
