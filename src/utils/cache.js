const redisClient = require('../config/redis');
const logger = require('./logger');

class CacheService {
  async get(key) {
    try {
      const data = await redisClient.get(key);
      return data ? JSON.parse(data) : null;
    } catch (err) {
      logger.error('Cache get error:', err);
      return null;
    }
  }

  async set(key, value, ttl = 3600) {
    try {
      await redisClient.setex(key, ttl, JSON.stringify(value));
      return true;
    } catch (err) {
      logger.error('Cache set error:', err);
      return false;
    }
  }

  async del(key) {
    try {
      await redisClient.del(key);
      return true;
    } catch (err) {
      logger.error('Cache delete error:', err);
      return false;
    }
  }

  async delPattern(pattern) {
    try {
      const keys = await redisClient.keys(pattern);
      if (keys.length > 0) {
        await redisClient.del(...keys);
      }
      return true;
    } catch (err) {
      logger.error('Cache delete pattern error:', err);
      return false;
    }
  }

  async increment(key, amount = 1) {
    try {
      return await redisClient.incrby(key, amount);
    } catch (err) {
      logger.error('Cache increment error:', err);
      return null;
    }
  }
}

module.exports = new CacheService();
