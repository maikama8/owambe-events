require('dotenv').config();
const { emailQueue, notificationQueue, analyticsQueue, reportQueue } = require('../config/queue');
const emailService = require('../services/email');
const notificationService = require('../services/notification');
const analyticsService = require('../services/analytics');
const logger = require('../utils/logger');

emailQueue.process(async (job) => {
  const { to, subject, html } = job.data;
  await emailService.sendEmail(to, subject, html);
  logger.info(`Email sent to ${to}`);
});

notificationQueue.process(async (job) => {
  const { userId, type, data } = job.data;
  await notificationService.create(userId, type, data);
  logger.info(`Notification created for user ${userId}`);
});

analyticsQueue.process(async (job) => {
  const { eventId, type, data } = job.data;
  
  switch (type) {
    case 'view':
      await analyticsService.trackView(eventId, data.userId, data.source);
      break;
    case 'sale':
      await analyticsService.trackTicketSale(eventId, data.revenue);
      break;
  }
  
  logger.info(`Analytics tracked: ${type} for event ${eventId}`);
});

reportQueue.process(async (job) => {
  const { eventId, type, email } = job.data;
  logger.info(`Generating ${type} report for event ${eventId}`);
  // Report generation logic here
});

logger.info('Worker started and processing jobs');
