# API Usage Logging

## Overview

The API Usage Logging system tracks all external API calls to Gemini AI and Google Maps services. This provides visibility into API usage patterns, helps with cost control, debugging, and performance monitoring.

## Features

- **Automatic Logging**: All calls to Gemini and Google Maps APIs are automatically logged
- **Performance Tracking**: Response times are recorded for each API call
- **Error Tracking**: Failed API calls are logged with error messages
- **Token Usage**: Gemini API token consumption is tracked
- **Database Persistence**: Logs are stored in MongoDB for historical analysis
- **Automatic Cleanup**: Logs older than 90 days are automatically deleted

## Data Model

### APIUsageLog Schema

```javascript
{
  userId: ObjectId,              // User who triggered the API call
  apiService: String,            // 'gemini' or 'google_maps'
  endpoint: String,              // API endpoint/function name
  requestData: Mixed,            // Sanitized request data
  responseStatus: String,        // 'success', 'error', or 'rate_limited'
  responseTime: Number,          // Response time in milliseconds
  errorMessage: String,          // Error message (if status is 'error')
  tokensUsed: Number,            // Tokens consumed (Gemini only)
  timestamp: Date,               // When the API call was made
  createdAt: Date,               // Auto-generated
  updatedAt: Date                // Auto-generated
}
```

### Indexes

The following indexes are created for optimal query performance:

- `userId` (ascending)
- `apiService` (ascending)
- `timestamp` (ascending)
- `responseStatus` (ascending)
- `userId + timestamp` (compound, descending timestamp)
- `apiService + timestamp` (compound, descending timestamp)
- `userId + apiService + timestamp` (compound, descending timestamp)
- `timestamp` (TTL index, expires after 90 days)

## Usage

### Automatic Logging

API usage is automatically logged when you call any function in the Gemini or Maps services. You just need to pass the `userId` parameter:

#### Gemini Service

```javascript
const geminiService = require('./services/geminiService');

// Generate waste insights
const result = await geminiService.generateWasteInsights(
  foodLogData,
  req.user.id  // Pass userId for logging
);

// Generate ESG recommendations
const recommendations = await geminiService.generateESGRecommendations(
  esgMetrics,
  req.user.id  // Pass userId for logging
);

// Analyze waste patterns
const patterns = await geminiService.analyzeWastePatterns(
  historicalData,
  req.user.id  // Pass userId for logging
);

// Generate analytics summary
const summary = await geminiService.generateAnalyticsSummary(
  aggregatedData,
  req.user.id  // Pass userId for logging
);
```

#### Maps Service

```javascript
const mapsService = require('./services/mapsService');

// Calculate route
const route = await mapsService.calculateRoute(
  origin,
  destination,
  req.user.id  // Pass userId for logging
);

// Get ETA
const eta = await mapsService.getETA(
  origin,
  destination,
  currentLocation,
  req.user.id  // Pass userId for logging
);

// Geocode address
const location = await mapsService.geocodeAddress(
  address,
  req.user.id  // Pass userId for logging
);

// Reverse geocode
const address = await mapsService.reverseGeocode(
  lat,
  lng,
  req.user.id  // Pass userId for logging
);

// Get distance matrix
const matrix = await mapsService.getDistanceMatrix(
  origins,
  destinations,
  req.user.id  // Pass userId for logging
);
```

### Querying Logs

#### Get logs for a specific user

```javascript
const APIUsageLog = require('./models/APIUsageLog');

const userLogs = await APIUsageLog.find({ userId: req.user.id })
  .sort({ timestamp: -1 })
  .limit(100);
```

#### Get logs for a specific service

```javascript
const geminiLogs = await APIUsageLog.find({ apiService: 'gemini' })
  .sort({ timestamp: -1 })
  .limit(100);
```

#### Get logs within a date range

```javascript
const startDate = new Date('2024-01-01');
const endDate = new Date('2024-01-31');

const logs = await APIUsageLog.find({
  timestamp: { $gte: startDate, $lte: endDate }
}).sort({ timestamp: -1 });
```

#### Get error logs

```javascript
const errorLogs = await APIUsageLog.find({ responseStatus: 'error' })
  .sort({ timestamp: -1 })
  .limit(50);
```

### Analytics Queries

#### Calculate total tokens used by a user

```javascript
const result = await APIUsageLog.aggregate([
  { $match: { userId: mongoose.Types.ObjectId(userId), apiService: 'gemini' } },
  { $group: { _id: null, totalTokens: { $sum: '$tokensUsed' } } }
]);

const totalTokens = result[0]?.totalTokens || 0;
```

#### Calculate average response time by service

```javascript
const result = await APIUsageLog.aggregate([
  { $group: { 
    _id: '$apiService', 
    avgResponseTime: { $avg: '$responseTime' },
    count: { $sum: 1 }
  } }
]);
```

#### Count API calls by endpoint

```javascript
const result = await APIUsageLog.aggregate([
  { $match: { apiService: 'gemini' } },
  { $group: { _id: '$endpoint', count: { $sum: 1 } } },
  { $sort: { count: -1 } }
]);
```

#### Calculate error rate by service

```javascript
const result = await APIUsageLog.aggregate([
  { $group: {
    _id: '$apiService',
    total: { $sum: 1 },
    errors: {
      $sum: { $cond: [{ $eq: ['$responseStatus', 'error'] }, 1, 0] }
    }
  } },
  { $project: {
    _id: 1,
    total: 1,
    errors: 1,
    errorRate: { $multiply: [{ $divide: ['$errors', '$total'] }, 100] }
  } }
]);
```

#### Get daily API usage statistics

```javascript
const result = await APIUsageLog.aggregate([
  { $match: { 
    timestamp: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
  } },
  { $group: {
    _id: {
      date: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
      service: '$apiService'
    },
    count: { $sum: 1 },
    avgResponseTime: { $avg: '$responseTime' },
    totalTokens: { $sum: '$tokensUsed' }
  } },
  { $sort: { '_id.date': -1 } }
]);
```

## Data Privacy

The logging system automatically sanitizes sensitive data:

- Passwords, tokens, API keys, and secrets are redacted
- Large strings are truncated to 1000 characters
- Only essential request/response metadata is stored

## Performance Considerations

- Logging is asynchronous and non-blocking
- Database errors during logging don't affect the main API flow
- Indexes ensure fast queries even with millions of log entries
- TTL index automatically removes old logs to prevent database bloat

## Monitoring and Alerts

You can set up monitoring alerts based on API usage logs:

1. **High Error Rate**: Alert when error rate exceeds 5%
2. **Slow Response Times**: Alert when average response time exceeds 3 seconds
3. **High Token Usage**: Alert when daily token usage exceeds budget
4. **Rate Limiting**: Alert when rate limit errors occur frequently

## Cost Control

Use the logs to:

- Track API costs by counting calls and tokens
- Identify users or features with high API usage
- Optimize API calls by caching frequently requested data
- Set usage quotas per user or organization

## Troubleshooting

### Logs not appearing in database

1. Check that MongoDB connection is established
2. Verify that `userId` is being passed to API functions
3. Check backend logs for database errors
4. Ensure the APIUsageLog model is properly imported

### High database storage usage

1. Verify TTL index is working (logs should auto-delete after 90 days)
2. Manually clean up old logs if needed:
   ```javascript
   await APIUsageLog.deleteMany({
     timestamp: { $lt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) }
   });
   ```

### Slow queries

1. Ensure indexes are created (check with `APIUsageLog.collection.getIndexes()`)
2. Use compound indexes for multi-field queries
3. Limit result sets with `.limit()`
4. Use aggregation pipelines for complex analytics

## Requirements

This feature implements **Requirement 15.4**: Log external API calls to Gemini_API and Google_Maps_API with request and response details.

## Related Files

- `backend/models/APIUsageLog.js` - Data model
- `backend/services/loggerService.js` - Logging service with database integration
- `backend/services/geminiService.js` - Gemini API integration with logging
- `backend/services/mapsService.js` - Google Maps API integration with logging
- `backend/__tests__/apiUsageLog.test.js` - Unit tests
