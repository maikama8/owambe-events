const Queue = require('bull');
const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD
};

const emailQueue = new Queue('email', { redis: redisConfig });
const notificationQueue = new Queue('notification', { redis: redisConfig });
const analyticsQueue = new Queue('analytics', { redis: redisConfig });
const reportQueue = new Queue('report', { redis: redisConfig });

module.exports = {
  emailQueue,
  notificationQueue,
  analyticsQueue,
  reportQueue
};
