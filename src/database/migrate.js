require('dotenv').config();
const mongoose = require('mongoose');
const logger = require('../utils/logger');

const migrations = [
  {
    version: 1,
    name: 'add_indexes',
    up: async () => {
      const Event = require('../models/Event');
      await Event.collection.createIndex({ startDate: 1 });
      await Event.collection.createIndex({ category: 1 });
      await Event.collection.createIndex({ 'location.coordinates': '2dsphere' });
      logger.info('Migration 1: Indexes created');
    }
  },
  {
    version: 2,
    name: 'add_analytics_fields',
    up: async () => {
      const Event = require('../models/Event');
      await Event.updateMany(
        { viewCount: { $exists: false } },
        { $set: { viewCount: 0, favoriteCount: 0 } }
      );
      logger.info('Migration 2: Analytics fields added');
    }
  }
];

async function runMigrations() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    logger.info('Connected to MongoDB');

    for (const migration of migrations) {
      logger.info(`Running migration ${migration.version}: ${migration.name}`);
      await migration.up();
    }

    logger.info('All migrations completed');
    process.exit(0);
  } catch (err) {
    logger.error('Migration error:', err);
    process.exit(1);
  }
}

runMigrations();
