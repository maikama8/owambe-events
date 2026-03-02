# Deployment Guide

## Docker Deployment

### Using Docker Compose

```bash
docker-compose up -d
```

This starts:
- API server on port 5000
- Worker process for background jobs
- MongoDB on port 27017
- Redis on port 6379

### Production Configuration

1. Set environment variables in `.env`
2. Use production MongoDB URI (MongoDB Atlas recommended)
3. Configure Redis (Redis Cloud or AWS ElastiCache)
4. Set up SSL/TLS certificates
5. Configure reverse proxy (Nginx)

## Manual Deployment

### Prerequisites
- Node.js 18+
- MongoDB 7+
- Redis 7+

### Steps

1. Install dependencies:
```bash
npm ci --only=production
```

2. Run migrations:
```bash
npm run migrate
```

3. Start server:
```bash
npm start
```

4. Start worker (separate process):
```bash
npm run worker
```

## Cloud Deployment

### AWS
- Use EC2 or ECS for application
- MongoDB Atlas for database
- ElastiCache for Redis
- S3 for file storage
- CloudWatch for logging

### Heroku
```bash
heroku create owambe-events
heroku addons:create mongolab
heroku addons:create heroku-redis
git push heroku main
```

## Environment Variables

Ensure all required variables from `.env.example` are set in production.

## Monitoring

- Check `/health` endpoint for service status
- Monitor logs in `logs/` directory
- Use CloudWatch or similar for production monitoring
- Set up alerts for errors and performance issues
