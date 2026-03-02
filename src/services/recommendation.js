const Event = require('../models/Event');
const Ticket = require('../models/Ticket');
const Favorite = require('../models/Favorite');
const cache = require('../utils/cache');

class RecommendationService {
  async getRecommendations(userId, limit = 10) {
    const cacheKey = `recommendations:${userId}`;
    const cached = await cache.get(cacheKey);
    if (cached) return cached;

    const userTickets = await Ticket.find({ user: userId })
      .populate('event')
      .limit(20);
    
    const userFavorites = await Favorite.find({ user: userId })
      .populate('event')
      .limit(20);

    const categories = new Set();
    [...userTickets, ...userFavorites].forEach(item => {
      if (item.event?.category) categories.add(item.event.category);
    });

    const recommendations = await Event.find({
      category: { $in: Array.from(categories) },
      startDate: { $gte: new Date() },
      isPublished: true
    })
      .sort({ viewCount: -1, createdAt: -1 })
      .limit(limit);

    await cache.set(cacheKey, recommendations, 3600);
    return recommendations;
  }
}

module.exports = new RecommendationService();
