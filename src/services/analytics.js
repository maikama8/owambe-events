const Analytics = require('../models/Analytics');
const cache = require('../utils/cache');
const logger = require('../utils/logger');

class AnalyticsService {
  async trackView(eventId, userId, source = 'direct') {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const analytics = await Analytics.findOneAndUpdate(
        { event: eventId, date: today },
        {
          $inc: {
            'metrics.views': 1,
            [`sources.${source}`]: 1
          }
        },
        { upsert: true, new: true }
      );

      const viewKey = `view:${eventId}:${userId}:${today.toISOString()}`;
      const isUnique = await cache.get(viewKey);
      
      if (!isUnique) {
        await Analytics.updateOne(
          { event: eventId, date: today },
          { $inc: { 'metrics.uniqueViews': 1 } }
        );
        await cache.set(viewKey, true, 86400);
      }

      return analytics;
    } catch (err) {
      logger.error('Analytics track view error:', err);
    }
  }

  async trackTicketSale(eventId, revenue) {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      await Analytics.findOneAndUpdate(
        { event: eventId, date: today },
        {
          $inc: {
            'metrics.ticketsSold': 1,
            'metrics.revenue': revenue
          }
        },
        { upsert: true }
      );
    } catch (err) {
      logger.error('Analytics track sale error:', err);
    }
  }

  async getEventAnalytics(eventId, startDate, endDate) {
    try {
      const cacheKey = `analytics:${eventId}:${startDate}:${endDate}`;
      const cached = await cache.get(cacheKey);
      if (cached) return cached;

      const analytics = await Analytics.find({
        event: eventId,
        date: { $gte: startDate, $lte: endDate }
      }).sort({ date: 1 });

      await cache.set(cacheKey, analytics, 1800);
      return analytics;
    } catch (err) {
      logger.error('Get analytics error:', err);
      throw err;
    }
  }
}

module.exports = new AnalyticsService();
