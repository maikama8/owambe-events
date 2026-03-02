# Owambe Events - Event Management Platform

Event management platform for weddings, tech events, meetups with ticket sales, RSVP, and QR check-in.

## Features

- Event CRUD operations with role-based access
- Ticket booking and payment via Paystack
- QR code generation for tickets
- Email notifications with ticket details
- Attendee management and check-in system
- Calendar view support (filter by date)
- Category-based event filtering

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment:
```bash
cp .env.example .env
# Edit .env with your credentials
```

3. Start MongoDB locally or use MongoDB Atlas

4. Run the server:
```bash
npm run dev
```

## API Endpoints

### Auth
- POST `/api/auth/register` - Register user
- POST `/api/auth/login` - Login user

### Events
- GET `/api/events` - List events (query: category, date, search)
- GET `/api/events/:id` - Get event details
- POST `/api/events` - Create event (organizer/admin)
- PUT `/api/events/:id` - Update event
- DELETE `/api/events/:id` - Delete event

### Tickets
- POST `/api/tickets/book` - Book ticket
- GET `/api/tickets/my-tickets` - User's tickets
- GET `/api/tickets/event/:eventId` - Event attendees (organizer)
- POST `/api/tickets/check-in/:ticketNumber` - Check-in attendee

### Webhooks
- POST `/webhooks/paystack` - Paystack payment webhook

## User Roles

- `user` - Can browse events and book tickets
- `organizer` - Can create and manage events
- `admin` - Full access

## Paystack Integration

Configure webhook URL in Paystack dashboard:
```
https://yourdomain.com/webhooks/paystack
```

## Advanced Features

- Real-time updates with Socket.io
- Redis caching for performance
- Background job processing with Bull
- Scheduled tasks with Agenda
- Analytics and reporting
- Social features (comments, favorites)
- Coupon system
- Multiple payment gateways (Paystack, Stripe)
- SMS notifications via Twilio
- Image optimization and S3 storage
- Comprehensive logging with Winston
- API documentation with Swagger
- Docker support
- Testing with Jest

## Architecture

- RESTful API with Express.js
- MongoDB with Mongoose ODM
- Redis for caching and sessions
- Bull for job queues
- Socket.io for real-time features
- AWS S3 for file storage
- Comprehensive middleware stack

## Development

Run with Docker:
```bash
docker-compose up
```

Run tests:
```bash
npm test
```

Run worker:
```bash
npm run worker
```

## API Documentation

Access Swagger docs at: `http://localhost:5000/api-docs`
