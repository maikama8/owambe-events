const cron = require('node-cron');
const Event = require('../models/Event');
const Ticket = require('../models/Ticket');
const User = require('../models/User');
const { sendEventReminderEmail } = require('../services/email');
const { createNotification } = require('../services/notification');

exports.scheduleEventReminders = () => {
  cron.schedule('0 9 * * *', async () => {
    try {
      console.log('Running event reminder job...');
      
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);
      
      const dayAfter = new Date(tomorrow);
      dayAfter.setDate(dayAfter.getDate() + 1);
      
      const upcomingEvents = await Event.find({
        status: 'published',
        date: { $gte: tomorrow, $lt: dayAfter }
      });
      
      for (const event of upcomingEvents) {
        const tickets = await Ticket.find({ 
          event: event._id, 
          status: { $in: ['confirmed', 'checked-in'] }
        }).populate('user');
        
        for (const ticket of tickets) {
          if (ticket.user && ticket.user.preferences.emailNotifications) {
            await sendEventReminderEmail(ticket.user, event, ticket);
            
            await createNotification({
              user: ticket.user._id,
              type: 'event_reminder',
              title: 'Event Tomorrow',
              message: `${event.title} is tomorrow at ${new Date(event.date).toLocaleTimeString()}`,
              relatedEvent: event._id,
              relatedTicket: ticket._id,
              channels: { inApp: true, email: true }
            });
          }
        }
      }
      
      console.log(`Sent reminders for ${upcomingEvents.length} events`);
    } catch (error) {
      console.error('Event reminder job error:', error);
    }
  });
};

exports.scheduleEventCompletion = () => {
  cron.schedule('0 */6 * * *', async () => {
    try {
      console.log('Running event completion job...');
      
      const now = new Date();
      const completedEvents = await Event.find({
        status: 'published',
        endDate: { $lt: now }
      });
      
      for (const event of completedEvents) {
        event.status = 'completed';
        await event.save();
        
        const tickets = await Ticket.find({ 
          event: event._id, 
          status: 'checked-in'
        });
        
        for (const ticket of tickets) {
          await createNotification({
            user: ticket.user,
            type: 'event_completed',
            title: 'Event Completed',
            message: `Thanks for attending ${event.title}! Please leave a review.`,
            relatedEvent: event._id,
            actionUrl: `/events/${event._id}/review`
          });
        }
      }
      
      console.log(`Marked ${completedEvents.length} events as completed`);
    } catch (error) {
      console.error('Event completion job error:', error);
    }
  });
};
