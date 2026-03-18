# Task 5.10 Implementation: API Usage Logging Model and Service

## Overview

This task implements comprehensive API usage logging for external services (Gemini AI and Google Maps). All API calls are now tracked in MongoDB with detailed metadata for monitoring, debugging, and cost control.

## Implementation Summary

### 1. Created APIUsageLog Model

**File**: `backend/models/APIUsageLog.js`

**Schema Fields**:
- `userId` (ObjectId, required, indexed) - User who triggered the API call
- `apiService` (String, required, indexed) - 'gemini' or 'google_maps'
- `endpoint` (String, required) - API endpoint/function name
- `requestData` (Mixed) - Sanitized request data
- `responseStatus` (String, required, indexed) - 'success', 'error', or 'rate_limited'
- `responseTime` (Number, required) - Response time in milliseconds
- `errorMessage` (String) - Error message if status is 'error'
- `tokensUsed` (Number) - Tokens consumed (Gemini only)
- `timestamp` (Date, indexed) - When the API call was made

**Indexes Created**:
- Single indexes: `userId`, `apiService`, `timestamp`, `responseStatus`
- Compound indexes:
  - `userId + timestamp` (descending)
  - `apiService + timestamp` (descending)
  - `userId + apiService + timestamp` (descending)
- TTL index on `timestamp` (expires after 90 days)

### 2. Enhanced Logger Service

**File**: `backend/services/loggerService.js`

**New Functions**:
- `logExternalAPI()` - Enhanced to accept `userId` and `tokensUsed` parameters
- `saveAPIUsageLog()` - Saves API usage logs to MongoDB asynchronously
- `sanitizeData()` - Sanitizes sensitive data before storing

**Features**:
- Asynchronous database logging (non-blocking)
- Automatic data sanitization (removes passwords, tokens, API keys)
- Truncates large strings to prevent database bloat
- Graceful error handling (database errors don't break API flow)

### 3. Integrated Logging into Gemini Service

**File**: `backend/services/geminiService.js`

**Updated Functions**:
- `generateWasteInsights(foodLogData, userId)` - Added userId parameter
- `generateESGRecommendations(esgMetrics, userId)` - Added userId parameter
- `analyzeWastePatterns(historicalData, userId)` - Added userId parameter
- `generateAnalyticsSummary(aggregatedData, userId)` - Added userId parameter

**Enhancements**:
- Extracts token usage from Gemini API responses (`response.usageMetadata.totalTokenCount`)
- Passes userId and tokensUsed to logger for database persistence
- Logs both successful and failed API calls

### 4. Integrated Logging into Maps Service

**File**: `backend/services/mapsService.js`

**Updated Functions**:
- `calculateRoute(origin, destination, userId)` - Added userId parameter
- `getETA(origin, destination, currentLocation, userId)` - Added userId parameter
- `geocodeAddress(address, userId)` - Added userId parameter
- `reverseGeocode(lat, lng, userId)` - Added userId parameter
- `getDistanceMatrix(origins, destinations, userId)` - Added userId parameter

**Enhancements**:
- Passes userId to logger for database persistence
- Logs both successful and failed API calls
- Tracks response times for performance monitoring

### 5. Created Comprehensive Tests

**File**: `backend/__tests__/apiUsageLog.test.js`

**Test Coverage**:
- Schema validation (required fields, enum values)
- Index verification (all indexes are created correctly)
- Query performance (userId, apiService, date range queries)
- Aggregation queries (token usage, response times, error rates)
- Edge cases (missing fields, invalid values)

**Test Suites**:
1. Schema Validation (8 tests)
2. Indexes (5 tests)
3. Query Performance (4 tests)
4. Aggregation (3 tests)

### 6. Created Documentation

**File**: `backend/API_USAGE_LOGGING.md`

**Documentation Includes**:
- Feature overview and benefits
- Data model schema and indexes
- Usage examples for both services
- Query examples for analytics
- Data privacy and security considerations
- Performance optimization tips
- Troubleshooting guide
- Cost control strategies

## Usage Example

### In API Routes

```javascript
// Example: Kitchen analytics endpoint
router.get('/analytics/insights', authenticateToken, async (req, res) => {
  try {
    const foodLogData = await getFoodLogData(req.user.id);
    
    // Pass userId to enable database logging
    const insights = await geminiService.generateWasteInsights(
      foodLogData,
      req.user.id  // <-- userId for logging
    );
    
    res.json({ success: true, data: insights });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});
```

### Querying Logs

```javascript
// Get user's API usage for the last 30 days
const logs = await APIUsageLog.find({
  userId: req.user.id,
  timestamp: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
}).sort({ timestamp: -1 });

// Calculate total tokens used
const result = await APIUsageLog.aggregate([
  { $match: { userId: mongoose.Types.ObjectId(userId), apiService: 'gemini' } },
  { $group: { _id: null, totalTokens: { $sum: '$tokensUsed' } } }
]);
```

## Benefits

1. **Cost Control**: Track API usage and token consumption per user
2. **Performance Monitoring**: Identify slow API calls and optimize
3. **Error Tracking**: Debug API failures with detailed error logs
4. **Usage Analytics**: Understand which features use the most API calls
5. **Compliance**: Maintain audit trail of all external API interactions
6. **Capacity Planning**: Forecast API usage and budget accordingly

## Data Privacy

- Sensitive fields (passwords, tokens, API keys) are automatically redacted
- Large strings are truncated to 1000 characters
- Only essential metadata is stored
- Logs automatically expire after 90 days

## Performance Impact

- **Minimal**: Logging is asynchronous and non-blocking
- Database errors don't affect API responses
- Indexes ensure fast queries even with millions of logs
- TTL index prevents database bloat

## Testing

Run the tests:
```bash
cd backend
npm test -- apiUsageLog.test.js
```

## Requirements Satisfied

✅ **Requirement 15.4**: Log external API calls to Gemini_API and Google_Maps_API with request and response details

## Files Created/Modified

### Created:
- `backend/models/APIUsageLog.js` - Data model
- `backend/__tests__/apiUsageLog.test.js` - Unit tests
- `backend/API_USAGE_LOGGING.md` - Documentation
- `backend/TASK-5.10-IMPLEMENTATION.md` - This file

### Modified:
- `backend/services/loggerService.js` - Added database logging
- `backend/services/geminiService.js` - Added userId parameter and token tracking
- `backend/services/mapsService.js` - Added userId parameter

## Next Steps

1. Update API route handlers to pass `userId` when calling Gemini/Maps services
2. Create admin dashboard to view API usage statistics
3. Set up monitoring alerts for high error rates or token usage
4. Implement usage quotas per user or organization
5. Create cost reports based on API usage data

## Notes

- The `userId` parameter is optional in service functions to maintain backward compatibility
- If `userId` is not provided, logs are still written to files/console but not to database
- Token usage is automatically extracted from Gemini API responses
- All timestamps are stored in UTC
- Logs older than 90 days are automatically deleted by MongoDB TTL index
