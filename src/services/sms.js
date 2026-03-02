const twilio = require('twilio');
const logger = require('../utils/logger');

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

class SMSService {
  async sendSMS(to, message) {
    try {
      const result = await client.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to
      });
      logger.info(`SMS sent to ${to}: ${result.sid}`);
      return result;
    } catch (err) {
      logger.error('SMS send error:', err);
      throw err;
    }
  }

  async sendTicketSMS(phoneNumber, ticketDetails) {
    const message = `Your ticket for ${ticketDetails.eventName} is confirmed! Ticket #${ticketDetails.ticketNumber}. Check-in: ${ticketDetails.checkInTime}`;
    return this.sendSMS(phoneNumber, message);
  }

  async sendReminderSMS(phoneNumber, eventName, eventDate) {
    const message = `Reminder: ${eventName} is tomorrow at ${eventDate}. See you there!`;
    return this.sendSMS(phoneNumber, message);
  }
}

module.exports = new SMSService();
