const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendEmail } = require('./email');

exports.createNotification = async (data) => {
  try {
    const user = await User.findById(data.user);
    if (!user) return;
    
    const notification = await Notification.create(data);
    
    if (data.channels?.email && user.preferences.emailNotifications) {
      await sendEmail({
        to: user.email,
        subject: data.title,
        html: `
          <h2>${data.title}</h2>
          <p>${data.message}</p>
          ${data.actionUrl ? `<a href="${data.actionUrl}">View Details</a>` : ''}
        `
      });
    }
    
    return notification;
  } catch (error) {
    console.error('Notification error:', error);
  }
};

exports.sendBulkNotifications = async (userIds, notificationData) => {
  try {
    const notifications = userIds.map(userId => ({
      ...notificationData,
      user: userId
    }));
    
    await Notification.insertMany(notifications);
    
    return { success: true, count: notifications.length };
  } catch (error) {
    console.error('Bulk notification error:', error);
    return { success: false, error: error.message };
  }
};
