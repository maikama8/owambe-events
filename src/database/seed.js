require('dotenv').config();
const mongoose = require('mongoose');
const { faker } = require('@faker-js/faker');
const User = require('../models/User');
const Event = require('../models/Event');
const logger = require('../utils/logger');

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    logger.info('Connected to MongoDB');

    await User.deleteMany({});
    await Event.deleteMany({});

    const users = await User.create([
      {
        name: 'Admin User',
        email: 'admin@owambe.com',
        password: 'password123',
        role: 'admin'
      },
      {
        name: 'Event Organizer',
        email: 'organizer@owambe.com',
        password: 'password123',
        role: 'organizer'
      }
    ]);

    const categories = ['wedding', 'tech', 'music', 'sports', 'business'];
    const events = [];

    for (let i = 0; i < 20; i++) {
      events.push({
        title: faker.company.catchPhrase(),
        description: faker.lorem.paragraphs(2),
        category: categories[Math.floor(Math.random() * categories.length)],
        startDate: faker.date.future(),
        endDate: faker.date.future(),
        location: {
          address: faker.location.streetAddress(),
          city: faker.location.city(),
          coordinates: [faker.location.longitude(), faker.location.latitude()]
        },
        organizer: users[1]._id,
        capacity: faker.number.int({ min: 50, max: 500 }),
        price: faker.number.int({ min: 0, max: 10000 })
      });
    }

    await Event.create(events);
    logger.info('Database seeded successfully');
    process.exit(0);
  } catch (err) {
    logger.error('Seed error:', err);
    process.exit(1);
  }
}

seed();
