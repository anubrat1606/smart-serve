# Logging Infrastructure

## Overview

The SmartServe backend now includes comprehensive logging infrastructure using Winston. This provides structured logging with multiple log levels, file rotation, and Docker support.

## Features

- **Multiple Log Levels**: error, warn, info, debug
- **File Transports**: Separate files for errors and combined logs
- **Log Rotation**: Automatic rotation when files reach 5MB (keeps 5 files)
- **Docker Support**: Outputs to stdout when `DOCKER_ENV=true`
- **Structured Logging**: JSON format for easy parsing
- **Request Logging**: Automatic logging of all API requests with timing
- **User Context**: Includes user information when available

## Configuration

Set the log level in your `.env` file:

```env
# Log levels: error, warn, info, debug
LOG_LEVEL=info

# Set to 'true' when running in Docker
DOCKER_ENV=false
```

## Log Files

When not running in Docker, logs are written to:

- `backend/logs/error.log` - Error messages only
- `backend/logs/combined.log` - All log messages

## Usage

### Basic Logging

```javascript
const logger = require('./services/loggerService');

// Standard log levels
logger.error('Something went wrong');
logger.warn('This is a warning');
logger.info('Informational message');
logger.debug('Debug information');
```

### Error Logging with Context

```javascript
logger.logError('Database query failed', {
  error: err.message,
  stack: err.stack,
  userId: req.user?.id,
  query: 'SELECT * FROM users'
});
```

### Authentication Failure Logging

```javascript
logger.logAuthFailure(email, 'Invalid password', req);
```

### External API Call Logging

```javascript
logger.logExternalAPI(
  'gemini',
  '/generate',
  { prompt: 'test' },
  { result: 'success' },
  250,
  'success'
);
```

## Request Logging Middleware

The request logging middleware is automatically applied to all routes. It logs:

- HTTP method
- Request path
- Status code
- Response time
- User context (if authenticated)
- IP address
- User agent

Example log entry:

```json
{
  "level": "info",
  "message": "API Request",
  "method": "GET",
  "path": "/api/kitchen/dashboard",
  "statusCode": 200,
  "responseTime": "150ms",
  "userId": "507f1f77bcf86cd799439011",
  "userEmail": "kitchen@example.com",
  "ip": "192.168.1.1",
  "userAgent": "Mozilla/5.0...",
  "timestamp": "2024-03-08T21:54:00.000Z"
}
```

## Docker Deployment

When running in Docker, set `DOCKER_ENV=true` in your environment variables. This will:

- Output all logs to stdout (no file writing)
- Use JSON format for easy parsing by log aggregation tools
- Allow Docker to capture and manage logs

## Requirements Satisfied

- **15.1**: Structured error logging with timestamp, user context, and stack trace
- **15.2**: API request logging with method, path, status code, and response time
- **15.3**: Authentication failure logging with email and failure reason
- **15.5**: Log file rotation to prevent disk space exhaustion
- **15.7**: Docker stdout logging support

## Testing

To test the logging infrastructure:

```bash
cd backend
node test-logger.js
```

This will generate sample log entries and create the log files.
