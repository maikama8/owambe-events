const https = require('https');

exports.initiatePayment = async (ticket, user, event, totalAmount) => {
  return new Promise((resolve, reject) => {
    const params = JSON.stringify({
      email: user.email,
      amount: (totalAmount || ticket.totalAmount) * 100,
      reference: ticket.ticketNumber,
      callback_url: `${process.env.CLIENT_URL}/payment/verify`,
      metadata: {
        ticket_id: ticket._id,
        event_id: event._id,
        user_id: user._id,
        custom_fields: [
          { display_name: 'Event', variable_name: 'event', value: event.title },
          { display_name: 'Ticket Type', variable_name: 'tier', value: ticket.tierName }
        ]
      }
    });

    const options = {
      hostname: 'api.paystack.co',
      port: 443,
      path: '/transaction/initialize',
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(params)
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        const response = JSON.parse(data);
        if (response.status) {
          ticket.paymentReference = response.data.reference;
          ticket.save();
          resolve(response.data);
        } else {
          reject(new Error(response.message));
        }
      });
    });

    req.on('error', reject);
    req.write(params);
    req.end();
  });
};
