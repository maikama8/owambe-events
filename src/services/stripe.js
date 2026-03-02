const Stripe = require('stripe');
const logger = require('../utils/logger');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

class StripeService {
  async createPaymentIntent(amount, currency = 'usd', metadata = {}) {
    try {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100),
        currency,
        metadata
      });
      return paymentIntent;
    } catch (err) {
      logger.error('Stripe payment intent error:', err);
      throw err;
    }
  }

  async createCheckoutSession(lineItems, metadata, successUrl, cancelUrl) {
    try {
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: lineItems,
        mode: 'payment',
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata
      });
      return session;
    } catch (err) {
      logger.error('Stripe checkout session error:', err);
      throw err;
    }
  }

  async refund(paymentIntentId, amount) {
    try {
      const refund = await stripe.refunds.create({
        payment_intent: paymentIntentId,
        amount: amount ? Math.round(amount * 100) : undefined
      });
      return refund;
    } catch (err) {
      logger.error('Stripe refund error:', err);
      throw err;
    }
  }
}

module.exports = new StripeService();
