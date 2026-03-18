# API Usage Logging - Quick Reference

## What Was Implemented

### 1. Database Model
```
APIUsageLog Collection
├── userId (indexed)
├── apiService: 'gemini' | 'google_maps' (indexed)
├── endpoint: function name
├── requestData: sanitized request
├── responseStatus: 'success' | 'error' | 'rate_limited' (indexed)
├── responseTime: milliseconds
├── errorMessage: error details
├── tokensUsed: Gemini tokens (optional)
└── timestamp (indexed, TTL 90 days)
```

### 2. Service Integration

#### Gemini Service Functions
```javascript
generateWasteInsights(foodLogData, userId)
generateESGRecommendations(esgMetrics, userId)
analyzeWastePatterns(historicalData, userId)
generateAnalyticsSummary(aggregatedData, userId)
```

#### Maps Service Functions
```javascript
calculateRoute(origin, destination, userId)
getETA(origin, destination, currentLocation, userId)
geocodeAddress(address, userId)
reverseGeocode(lat, lng, userId)
getDistanceMatrix(origins, destinations, userId)
```

### 3. Logger Service Enhancement
```javascript
// Enhanced function signature
logger.logExternalAPI(
  service,        // 'gemini' or 'google_maps'
  endpoint,       // function name
  requestData,    // sanitized request
  responseData,   // sanitized response
  responseTime,   // milliseconds
  status,         // 'success', 'error', or 'rate_limited'
  userId,         // user ID (NEW)
  tokensUsed      // token count (NEW, Gemini only)
)
```

## Quick Start

### 1. Use in API Routes
```javascript
router.get('/analytics', authenticateToken, async (req, res) => {
  const insights = await geminiService.generateWasteInsights(
    data,
    req.user.id  // Pass userId here
  );
  res.json(insights);
});
```

### 2. Query Logs
```javascript
// Get user's recent logs
const logs = await APIUsageLog.find({ userId })
  .sort({ timestamp: -1 })
  .limit(100);

// Calculate total tokens
const result = await APIUsageLog.aggregate([
  { $match: { userId, apiService: 'gemini' } },
  { $group: { _id: null, total: { $sum: '$tokensUsed' } } }
]);
```

### 3. Monitor Performance
```javascript
// Average response time by service
const stats = await APIUsageLog.aggregate([
  { $group: { 
    _id: '$apiService',
    avgTime: { $avg: '$responseTime' },
    count: { $sum: 1 }
  }}
]);
```

## Key Features

✅ Automatic logging for all external API calls
✅ Token usage tracking (Gemini)
✅ Performance monitoring (response times)
✅ Error tracking with details
✅ Automatic data sanitization
✅ 90-day auto-cleanup (TTL index)
✅ Optimized indexes for fast queries
✅ Non-blocking async logging
✅ Comprehensive test coverage

## Files

- `models/APIUsageLog.js` - Data model
- `services/loggerService.js` - Enhanced logger
- `services/geminiService.js` - Gemini integration
- `services/mapsService.js` - Maps integration
- `__tests__/apiUsageLog.test.js` - Tests
- `API_USAGE_LOGGING.md` - Full documentation
- `TASK-5.10-IMPLEMENTATION.md` - Implementation details

## Requirements

✅ Requirement 15.4: Log external API calls with request/response details
