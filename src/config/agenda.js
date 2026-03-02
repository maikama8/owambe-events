const Agenda = require('agenda');
const logger = require('../utils/logger');

const agenda = new Agenda({
  db: { address: process.env.MONGODB_URI, collection: 'jobs' },
  processEvery: '1 minute'
});

agenda.define('send event reminder', async (job) => {
  const { eventId } = job.attrs.data;
  logger.info(`Sending reminders for event ${eventId}`);
  // Reminder logic here
});

agenda.define('cleanup expired tickets', async () => {
  logger.info('Cleaning up expired tickets');
  // Cleanup logic here
});

agenda.define('generate daily analytics', async () => {
  logger.info('Generating daily analytics');
  // Analytics generation logic
});

(async () => {
  await agenda.start();
  
  await agenda.every('24 hours', 'cleanup expired tickets');
  await agenda.every('1 day', 'generate daily analytics');
  
  logger.info('Agenda scheduler started');
})();

module.exports = agenda;
