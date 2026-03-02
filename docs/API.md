# API Documentation

## Authentication

All authenticated endpoints require a Bearer token in the Authorization header:
```
Authorization: Bearer <token>
```

## Endpoints

### Auth
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Events
- `GET /api/events` - List events (supports filtering)
- `GET /api/events/:id` - Get event details
- `POST /api/events` - Create event (organizer/admin)
- `PUT /api/events/:id` - Update event
- `DELETE /api/events/:id` - Delete event

### Tickets
- `POST /api/tickets/book` - Book ticket
- `GET /api/tickets/my-tickets` - User's tickets
- `POST /api/tickets/check-in/:ticketNumber` - Check-in

### Comments
- `POST /api/comments` - Add comment
- `GET /api/comments/event/:eventId` - Get event comments
- `POST /api/comments/:id/like` - Like/unlike comment

### Favorites
- `POST /api/favorites` - Toggle favorite
- `GET /api/favorites/my-favorites` - Get user favorites

### Search
- `GET /api/search?q=query&category=tech&city=Lagos` - Search events

### Admin
- `GET /api/admin/dashboard` - Admin dashboard stats
- `GET /api/admin/users` - List users
- `PATCH /api/admin/users/:id/role` - Update user role

## Rate Limiting

- 100 requests per 15 minutes per IP
- Authenticated users: 200 requests per 15 minutes

## Error Responses

All errors follow this format:
```json
{
  "error": "Error message"
}
```

Status codes:
- 400: Bad Request
- 401: Unauthorized
- 403: Forbidden
- 404: Not Found
- 409: Conflict
- 500: Internal Server Error
