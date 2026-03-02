const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

exports.sendEmail = async ({ to, subject, html }) => {
  try {
    await transporter.sendMail({
      from: `Owambe Events <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html
    });
  } catch (error) {
    console.error('Email send error:', error);
  }
};

exports.sendTicketEmail = async (user, event, ticket) => {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; }
        .content { background: #f9f9f9; padding: 30px; }
        .ticket-info { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .qr-code { text-align: center; margin: 20px 0; }
        .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
        .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 10px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🎉 Your Ticket is Confirmed!</h1>
        </div>
        <div class="content">
          <p>Hi ${user.name},</p>
          <p>Great news! Your ticket for <strong>${event.title}</strong> has been confirmed.</p>
          
          <div class="ticket-info">
            <h3>Event Details</h3>
            <p><strong>📅 Date:</strong> ${new Date(event.date).toLocaleString('en-US', { 
              weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
            })}</p>
            <p><strong>📍 Venue:</strong> ${event.location.venue}</p>
            <p><strong>🏠 Address:</strong> ${event.location.address}, ${event.location.city}</p>
            <p><strong>🎫 Ticket Type:</strong> ${ticket.tierName}</p>
            <p><strong>🔢 Ticket Number:</strong> ${ticket.ticketNumber}</p>
          </div>
          
          <div class="qr-code">
            <p><strong>Your QR Code:</strong></p>
            <img src="${ticket.qrCode}" alt="QR Code" style="max-width: 200px;" />
            <p style="font-size: 12px; color: #666;">Present this QR code at the event entrance</p>
          </div>
          
          <div style="text-align: center;">
            <a href="${process.env.CLIENT_URL}/tickets/${ticket.ticketNumber}" class="button">View Ticket</a>
          </div>
          
          <p style="margin-top: 30px;">We're excited to see you at the event!</p>
        </div>
        <div class="footer">
          <p>© ${new Date().getFullYear()} Owambe Events. All rights reserved.</p>
          <p>If you have any questions, contact us at support@owambe.com</p>
        </div>
      </div>
    </body>
    </html>
  `;
  
  await this.sendEmail({
    to: user.email,
    subject: `Your Ticket for ${event.title}`,
    html
  });
};

exports.sendEventReminderEmail = async (user, event, ticket) => {
  const html = `
    <!DOCTYPE html>
    <html>
    <body style="font-family: Arial, sans-serif;">
      <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2>⏰ Event Reminder</h2>
        <p>Hi ${user.name},</p>
        <p>This is a friendly reminder that <strong>${event.title}</strong> is coming up soon!</p>
        <p><strong>Date:</strong> ${new Date(event.date).toLocaleString()}</p>
        <p><strong>Location:</strong> ${event.location.venue}, ${event.location.address}</p>
        <p>Don't forget to bring your ticket!</p>
        <a href="${process.env.CLIENT_URL}/tickets/${ticket.ticketNumber}" style="display: inline-block; padding: 10px 20px; background: #667eea; color: white; text-decoration: none; border-radius: 5px;">View Ticket</a>
      </div>
    </body>
    </html>
  `;
  
  await this.sendEmail({
    to: user.email,
    subject: `Reminder: ${event.title} is coming up!`,
    html
  });
};
