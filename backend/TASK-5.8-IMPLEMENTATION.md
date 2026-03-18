# Task 5.8: Rate Limiting Middleware Implementation

## Overview
Implemented comprehensive rate limiting middleware with sliding window algorithm for API protection and external service quota management.

## Implementation Details

### Files Created
1. **`backend/middleware/rateLimiter.js`** - Main rate limiter middleware
2. **`backend/__tests__/rateLimiter.test.js`** - Comprehensive unit tests
3. **`backend/test-rate-limiter.js`** - Manual test script

### Features Implemented

#### 1. Sliding Window Algorithm
- Accurate rate limiting using timestamp-based sliding window
- Automatically removes expired requests from tracking
- Memory-efficient implementation

#### 2. In-Memory Storage
- Uses JavaScript Map for fast lookups
- Key format: `userId:endpoint`
- Automatic cleanup every 5 minutes to prevent memory leaks

#### 3. Rate Limit Configurations

**Gemini API:**
- Limit: 100 requests per hour per user
- Window: 3,600,000 ms (1 hour)
- Endpoint: 'gemini'

**Google Maps API:**
- Limit: 500 requests per day
- Window: 86,400,000 ms (24 hours)
- Endpoint: 'maps'

**General API:**
- Limit: 1000 requests per 15 minutes
- Window: 900,000 ms (15 minutes)
- Endpoint: 'api'

#### 4. 429 Error Response
When rate limit is exceeded:
```json
{
  "success": false,
  "message": "Rate limit exceeded. Please try again later.",
  "retryAfter": 3600,
  "limit": 100,
  "window": 3600
}
```

Headers:
- `Retry-After`: Seconds until oldest request expires
- `X-RateLimit-Limit`: Maximum requests allowed
- `X-RateLimit-Remaining`: Remaining requests in window
- `X-RateLimit-Reset`: ISO timestamp when window resets

#### 5. Rate Limit Violation Logging
All violations are logged with:
- User ID and email
- Endpoint identifier
- Request path and method
- Retry-after time
- Timestamp

#### 6. Per-User Rate Limiting
- Each user has independent rate limits
- Unauthenticated requests skip rate limiting
- Separate tracking per endpoint

### API Usage

#### Basic Usage
```javascript
const { rateLimiters } = require('./middleware/rateLimiter');

// Apply to routes
router.get('/analytics/insights', 
  protect, 
  rateLimiters.gemini, 
  getInsights
);
```

#### Custom Rate Limiter
```javascript
const { createRateLimiter } = require('./middleware/rateLimiter');

const customLimiter = createRateLimiter({
  max: 50,
  windowMs: 60000, // 1 minute
  endpoint: 'custom',
  message: 'Custom rate limit exceeded'
});

router.post('/custom-endpoint', protect, customLimiter, handler);
```

#### Utility Functions

**Get Rate Limit Status:**
```javascript
const { getRateLimitStatus } = require('./middleware/rateLimiter');

const status = getRateLimitStatus(userId, 'gemini', 3600000);
// Returns: { requestCount, oldestRequest, newestRequest }
```

**Clear Rate Limits:**
```javascript
const { clearRateLimit } = require('./middleware/rateLimiter');

// Clear specific endpoint
clearRateLimit(userId, 'gemini');

// Clear all endpoints for user
clearRateLimit(userId);
```

**Get Statistics:**
```javascript
const { getStats } = require('./middleware/rateLimiter');

const stats = getStats();
// Returns: { totalKeys, memoryUsage, configs }
```

### Integration Points

The rate limiter should be applied to the following routes:

#### Gemini API Routes (100/hour)
- `GET /api/analytics/kitchen/insights`
- `GET /api/esg/compliance/recommendations`
- Any route using `geminiService`

#### Google Maps API Routes (500/day)
- `POST /api/tracking/start`
- `PUT /api/tracking/:trackingId/location`
- Any route using `mapsService`

#### General API Routes (1000/15min)
- All authenticated API endpoints as a baseline protection

### Example Integration

```javascript
// In routes/analytics.js
const { protect } = require('../middleware/auth');
const { rateLimiters } = require('../middleware/rateLimiter');

router.get('/kitchen/insights', 
  protect,                    // Authentication
  rateLimiters.gemini,        // Rate limiting
  async (req, res) => {
    // Handler code
  }
);
```

### Testing

#### Unit Tests
Run with: `npm test -- rateLimiter.test.js`

Tests cover:
- Basic rate limiting (allow/block)
- Sliding window algorithm
- Per-user rate limiting
- Rate limit headers
- Status tracking
- Clear functionality
- Pre-configured limiters
- Statistics

#### Manual Testing
Run with: `node test-rate-limiter.js`

Provides visual output for:
- Basic rate limiting
- Per-user isolation
- Header generation
- Status tracking
- Configuration validation
- Unauthenticated request handling

### Memory Management

#### Automatic Cleanup
- Runs every 5 minutes
- Removes entries with no requests in last 24 hours
- Logs cleanup statistics at debug level

#### Memory Monitoring
```javascript
const stats = getStats();
console.log('Memory usage:', stats.memoryUsage);
console.log('Active keys:', stats.totalKeys);
```

### Error Handling

#### No Authenticated User
- Logs warning
- Allows request to proceed
- Useful for public endpoints

#### Rate Limit Exceeded
- Returns 429 status code
- Includes retry-after header
- Logs violation with full context
- Provides user-friendly error message

### Performance Considerations

1. **In-Memory Storage**: Fast lookups, O(1) complexity
2. **Sliding Window**: Accurate but requires filtering old requests
3. **Cleanup Interval**: Prevents memory leaks without impacting performance
4. **Per-User Tracking**: Scales linearly with active users

### Security Features

1. **Per-User Limits**: Prevents single user from exhausting quotas
2. **Endpoint Isolation**: Different limits for different services
3. **Automatic Cleanup**: Prevents memory exhaustion attacks
4. **Detailed Logging**: Audit trail for rate limit violations

### Requirements Satisfied

✅ **Requirement 6.6**: Rate limiting for Gemini API (100/hour)
✅ **Requirement 12.1**: Rate limiting for Gemini API
✅ **Requirement 12.2**: Rate limiting for Google Maps API (500/day)
✅ **Requirement 12.3**: 429 error response with retry-after header
✅ **Requirement 12.5**: Rate limit violation logging
✅ **Requirement 12.6**: User-friendly error messages

### Next Steps

To complete the integration:

1. **Apply to Analytics Routes**:
   - Add `rateLimiters.gemini` to Gemini-powered endpoints
   - Update `routes/analytics.js`

2. **Apply to Tracking Routes**:
   - Add `rateLimiters.googleMaps` to Maps-powered endpoints
   - Update `routes/tracking.js`

3. **Apply to ESG Routes**:
   - Add `rateLimiters.gemini` to AI recommendation endpoints
   - Update `routes/esg.js`

4. **Add General Rate Limiting**:
   - Apply `rateLimiters.general` to all authenticated routes
   - Add to `server.js` as global middleware (optional)

5. **Monitor and Tune**:
   - Monitor rate limit violations in logs
   - Adjust limits based on actual usage patterns
   - Consider Redis for distributed deployments

### Configuration

Rate limits can be adjusted by modifying `rateLimitConfigs` in `rateLimiter.js`:

```javascript
const rateLimitConfigs = {
  gemini: {
    max: 100,              // Adjust based on API quota
    windowMs: 3600000,     // 1 hour
    endpoint: 'gemini',
    message: 'Gemini API rate limit exceeded. Please try again later.'
  },
  // ... other configs
};
```

### Monitoring

Monitor rate limiter health:

```javascript
// Add to health check endpoint
app.get('/api/health', (req, res) => {
  const rateLimiterStats = getStats();
  res.json({
    status: 'ok',
    rateLimiter: {
      activeKeys: rateLimiterStats.totalKeys,
      memoryUsage: rateLimiterStats.memoryUsage.heapUsed
    }
  });
});
```

## Conclusion

The rate limiting middleware is fully implemented with:
- ✅ Sliding window algorithm
- ✅ In-memory Map storage
- ✅ Configured rate limits for Gemini, Maps, and General API
- ✅ 429 error responses with retry-after headers
- ✅ Comprehensive logging
- ✅ Per-user tracking
- ✅ Automatic cleanup
- ✅ Utility functions for monitoring and management
- ✅ Comprehensive test coverage

The middleware is ready to be applied to protected routes throughout the application.
