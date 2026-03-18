# Rate Limiter Integration Guide

## Overview
This guide shows how to integrate the rate limiting middleware into existing routes.

## Quick Start

### 1. Import the Rate Limiter
```javascript
const { rateLimiters } = require('../middleware/rateLimiter');
```

### 2. Apply to Routes
Add the rate limiter middleware between authentication and your route handler:

```javascript
router.get('/endpoint', 
  protect,              // Authentication first
  rateLimiters.gemini,  // Then rate limiting
  handler               // Finally your handler
);
```

## Integration Examples

### Example 1: Analytics Routes (Gemini API)

**File: `backend/routes/analytics.js`**

```javascript
const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const { rateLimiters } = require('../middleware/rateLimiter');
const geminiService = require('../services/geminiService');

const router = express.Router();

// Apply authentication to all routes
router.use(protect);

/**
 * GET /api/analytics/kitchen/insights
 * Rate limited: 100 requests per hour (Gemini API quota)
 */
router.get('/kitchen/insights', 
  authorize('kitchen', 'admin'),
  rateLimiters.gemini,  // <-- Add rate limiter here
  async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      
      // Aggregate user's food log data
      const foodLogData = await aggregateFoodLogs(req.user.id, startDate, endDate);
      
      // Call Gemini API
      const insights = await geminiService.generateWasteInsights(foodLogData);
      
      res.json({
        success: true,
        data: insights,
        cached: false
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to generate insights',
        error: error.message
      });
    }
  }
);

module.exports = router;
```

### Example 2: ESG Routes (Gemini API)

**File: `backend/routes/esg.js`**

```javascript
const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const { rateLimiters } = require('../middleware/rateLimiter');
const geminiService = require('../services/geminiService');

const router = express.Router();
router.use(protect);

/**
 * GET /api/esg/compliance/recommendations
 * Rate limited: 100 requests per hour (Gemini API quota)
 */
router.get('/compliance/recommendations',
  authorize('government', 'admin'),
  rateLimiters.gemini,  // <-- Add rate limiter here
  async (req, res) => {
    try {
      const { region } = req.query;
      
      // Get current ESG metrics
      const metrics = await getESGMetrics(region);
      
      // Get AI recommendations
      const recommendations = await geminiService.generateESGRecommendations(metrics);
      
      res.json({
        success: true,
        data: recommendations
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to generate recommendations',
        error: error.message
      });
    }
  }
);

module.exports = router;
```

### Example 3: Tracking Routes (Google Maps API)

**File: `backend/routes/tracking.js`**

```javascript
const express = require('express');
const { protect } = require('../middleware/auth');
const { rateLimiters } = require('../middleware/rateLimiter');
const mapsService = require('../services/mapsService');

const router = express.Router();
router.use(protect);

/**
 * POST /api/tracking/start
 * Rate limited: 500 requests per day (Google Maps quota)
 */
router.post('/start',
  rateLimiters.googleMaps,  // <-- Add rate limiter here
  async (req, res) => {
    try {
      const { pickupId, kitchenLocation, ngoLocation } = req.body;
      
      // Calculate route using Google Maps
      const route = await mapsService.calculateRoute(
        kitchenLocation,
        ngoLocation
      );
      
      // Get ETA
      const eta = await mapsService.getETA(
        kitchenLocation,
        ngoLocation,
        ngoLocation
      );
      
      res.json({
        success: true,
        data: {
          route,
          estimatedArrival: eta
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to start tracking',
        error: error.message
      });
    }
  }
);

/**
 * PUT /api/tracking/:trackingId/location
 * Rate limited: 500 requests per day (Google Maps quota)
 */
router.put('/:trackingId/location',
  rateLimiters.googleMaps,  // <-- Add rate limiter here
  async (req, res) => {
    try {
      const { trackingId } = req.params;
      const { currentLocation } = req.body;
      
      // Get tracking session
      const session = await getTrackingSession(trackingId);
      
      // Update ETA with new location
      const eta = await mapsService.getETA(
        session.kitchenLocation,
        currentLocation,
        currentLocation
      );
      
      res.json({
        success: true,
        data: {
          estimatedArrival: eta
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to update location',
        error: error.message
      });
    }
  }
);

module.exports = router;
```

### Example 4: General API Rate Limiting

**File: `backend/server.js`**

Apply general rate limiting to all authenticated routes:

```javascript
const express = require('express');
const { rateLimiters } = require('./middleware/rateLimiter');

const app = express();

// ... other middleware ...

// Apply general rate limiting to all API routes
// This provides baseline protection (1000 requests per 15 minutes)
app.use('/api', rateLimiters.general);

// ... route definitions ...
```

## Custom Rate Limiters

For specific use cases, create custom rate limiters:

```javascript
const { createRateLimiter } = require('../middleware/rateLimiter');

// Custom rate limiter for file uploads
const uploadLimiter = createRateLimiter({
  max: 10,                    // 10 uploads
  windowMs: 60 * 60 * 1000,   // per hour
  endpoint: 'upload',
  message: 'Upload limit exceeded. Please try again later.'
});

router.post('/upload',
  protect,
  uploadLimiter,
  uploadHandler
);
```

## Multiple Rate Limiters

Apply multiple rate limiters to a single route:

```javascript
// Apply both general and specific rate limiting
router.get('/expensive-operation',
  protect,
  rateLimiters.general,   // General API limit
  rateLimiters.gemini,    // Gemini-specific limit
  expensiveHandler
);
```

## Monitoring Rate Limits

### Check User's Rate Limit Status

```javascript
const { getRateLimitStatus } = require('../middleware/rateLimiter');

router.get('/rate-limit-status', protect, (req, res) => {
  const geminiStatus = getRateLimitStatus(
    req.user.id,
    'gemini',
    3600000  // 1 hour window
  );
  
  const mapsStatus = getRateLimitStatus(
    req.user.id,
    'maps',
    86400000  // 24 hour window
  );
  
  res.json({
    success: true,
    data: {
      gemini: {
        requestCount: geminiStatus.requestCount,
        limit: 100,
        window: '1 hour'
      },
      maps: {
        requestCount: mapsStatus.requestCount,
        limit: 500,
        window: '24 hours'
      }
    }
  });
});
```

### Admin: Clear Rate Limits

```javascript
const { clearRateLimit } = require('../middleware/rateLimiter');

router.post('/admin/clear-rate-limit',
  protect,
  authorize('admin'),
  (req, res) => {
    const { userId, endpoint } = req.body;
    
    clearRateLimit(userId, endpoint);
    
    res.json({
      success: true,
      message: 'Rate limit cleared'
    });
  }
);
```

### System Statistics

```javascript
const { getStats } = require('../middleware/rateLimiter');

router.get('/admin/rate-limiter-stats',
  protect,
  authorize('admin'),
  (req, res) => {
    const stats = getStats();
    
    res.json({
      success: true,
      data: {
        activeUsers: stats.totalKeys,
        memoryUsage: stats.memoryUsage,
        configurations: stats.configs
      }
    });
  }
);
```

## Error Handling

### Client-Side Handling

When a 429 response is received:

```javascript
// Frontend example
async function makeAPICall() {
  try {
    const response = await fetch('/api/analytics/insights', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    if (response.status === 429) {
      const data = await response.json();
      const retryAfter = data.retryAfter;
      
      // Show user-friendly message
      showNotification(
        `Rate limit exceeded. Please try again in ${retryAfter} seconds.`,
        'warning'
      );
      
      // Optionally retry after delay
      setTimeout(() => makeAPICall(), retryAfter * 1000);
      return;
    }
    
    const data = await response.json();
    // Handle success
  } catch (error) {
    console.error('API call failed:', error);
  }
}
```

### Backend Error Handling

The rate limiter automatically:
1. Returns 429 status code
2. Includes retry-after header
3. Logs violation with full context
4. Provides user-friendly error message

No additional error handling needed in route handlers.

## Testing Rate Limits

### Manual Testing

```bash
# Test Gemini rate limit (100/hour)
for i in {1..105}; do
  curl -H "Authorization: Bearer $TOKEN" \
       http://localhost:5000/api/analytics/insights
  echo "Request $i"
done

# Requests 101-105 should return 429
```

### Automated Testing

```javascript
describe('Rate Limiting', () => {
  it('should enforce Gemini API rate limit', async () => {
    const token = await getAuthToken('kitchen');
    
    // Make 100 requests (should all pass)
    for (let i = 0; i < 100; i++) {
      const res = await request(app)
        .get('/api/analytics/insights')
        .set('Authorization', `Bearer ${token}`);
      
      expect(res.status).toBe(200);
    }
    
    // 101st request should be blocked
    const res = await request(app)
      .get('/api/analytics/insights')
      .set('Authorization', `Bearer ${token}`);
    
    expect(res.status).toBe(429);
    expect(res.body.retryAfter).toBeDefined();
  });
});
```

## Best Practices

### 1. Order of Middleware
Always apply middleware in this order:
```javascript
router.get('/endpoint',
  protect,           // 1. Authentication
  authorize('role'), // 2. Authorization
  rateLimiters.xxx,  // 3. Rate limiting
  handler            // 4. Handler
);
```

### 2. Choose Appropriate Limiter
- Use `rateLimiters.gemini` for Gemini API calls
- Use `rateLimiters.googleMaps` for Google Maps API calls
- Use `rateLimiters.general` for general API protection
- Create custom limiters for specific needs

### 3. Monitor and Adjust
- Check logs for rate limit violations
- Adjust limits based on actual usage
- Consider user feedback on limits

### 4. Inform Users
- Display rate limit info in UI
- Show remaining requests
- Provide clear error messages

### 5. Handle Gracefully
- Implement retry logic with exponential backoff
- Cache responses when possible
- Queue requests on client side

## Troubleshooting

### Issue: Rate limits too strict
**Solution**: Adjust limits in `rateLimitConfigs`:
```javascript
// In rateLimiter.js
const rateLimitConfigs = {
  gemini: {
    max: 200,  // Increase from 100
    windowMs: 60 * 60 * 1000
  }
};
```

### Issue: Memory usage growing
**Solution**: Check cleanup interval and active keys:
```javascript
const stats = getStats();
console.log('Active keys:', stats.totalKeys);
console.log('Memory:', stats.memoryUsage);
```

### Issue: Rate limits not working
**Solution**: Ensure:
1. User is authenticated (`req.user` exists)
2. Middleware is applied in correct order
3. Rate limiter is imported correctly

### Issue: Need to reset limits for testing
**Solution**: Use `clearRateLimit()`:
```javascript
clearRateLimit(userId);  // Clear all
clearRateLimit(userId, 'gemini');  // Clear specific
```

## Production Considerations

### 1. Distributed Systems
For multi-server deployments, consider using Redis:
```javascript
// Future enhancement: Redis-based rate limiting
const redis = require('redis');
const client = redis.createClient();

// Store rate limit data in Redis instead of Map
```

### 2. Monitoring
Integrate with monitoring tools:
```javascript
// Send metrics to monitoring service
const stats = getStats();
monitoring.gauge('rate_limiter.active_keys', stats.totalKeys);
monitoring.gauge('rate_limiter.memory', stats.memoryUsage.heapUsed);
```

### 3. Alerting
Set up alerts for:
- High rate limit violation rates
- Memory usage spikes
- Unusual patterns

## Summary

The rate limiter is now ready to be integrated into your routes. Follow these steps:

1. ✅ Import `rateLimiters` from middleware
2. ✅ Apply appropriate limiter to routes
3. ✅ Test rate limiting behavior
4. ✅ Monitor logs for violations
5. ✅ Adjust limits as needed

For questions or issues, refer to:
- `backend/middleware/rateLimiter.js` - Implementation
- `backend/__tests__/rateLimiter.test.js` - Test examples
- `backend/TASK-5.8-IMPLEMENTATION.md` - Detailed documentation
