# Gemini AI Service

## Overview

The Gemini AI Service integrates Google's Gemini API to provide AI-powered analytics and insights for the SmartServe platform. This service enables intelligent waste reduction recommendations, ESG compliance suggestions, waste pattern analysis, and automated analytics summaries.

## Features

- **Waste Insights Generation**: AI-powered recommendations for kitchen waste reduction
- **ESG Recommendations**: Compliance improvement suggestions based on current metrics
- **Waste Pattern Analysis**: Trend identification and prediction from historical data
- **Analytics Summaries**: Automated executive summaries of aggregated data
- **Fallback Support**: Graceful degradation when API is unavailable
- **Comprehensive Logging**: All API calls tracked with response times and status

## Configuration

### Environment Variables

```bash
# Required for AI features
GEMINI_API_KEY=your_gemini_api_key_here
```

### Model Configuration

```javascript
{
  model: 'gemini-pro',
  maxTokens: 1024,
  temperature: 0.7,
  cacheTimeout: 3600000 // 1 hour
}
```

## API Reference

### `initGeminiClient()`

Initializes the Gemini client with the API key from environment variables.

**Returns:** `boolean` - True if initialization successful

**Example:**
```javascript
const geminiService = require('./services/geminiService');
const initialized = geminiService.initGeminiClient();
```

### `isAvailable()`

Checks if the Gemini service is available and properly configured.

**Returns:** `boolean` - True if service is available

**Example:**
```javascript
if (geminiService.isAvailable()) {
  // Use AI features
} else {
  // Use fallback logic
}
```

### `generateWasteInsights(foodLogData)`

Generates AI-powered waste reduction recommendations for kitchens.

**Parameters:**
- `foodLogData` (Object):
  - `logs` (Array): Array of food log entries
  - `kitchenId` (String): Kitchen identifier
  - `startDate` (Date): Analysis start date
  - `endDate` (Date): Analysis end date

**Returns:** `Promise<Object>`
```javascript
{
  success: true,
  data: {
    recommendations: ["recommendation 1", "recommendation 2", ...],
    highWasteAreas: ["area 1", "area 2", ...],
    portionSuggestions: "suggestion text",
    timingRecommendations: "timing text"
  },
  generatedAt: "2024-01-15T10:30:00.000Z"
}
```

**Example:**
```javascript
const insights = await geminiService.generateWasteInsights({
  logs: [
    { mealType: 'lunch', wasteAmount: 5.2 },
    { mealType: 'dinner', wasteAmount: 3.8 }
  ],
  kitchenId: 'kitchen-123',
  startDate: '2024-01-01',
  endDate: '2024-01-31'
});
```

### `generateESGRecommendations(esgMetrics)`

Generates ESG compliance recommendations based on current metrics.

**Parameters:**
- `esgMetrics` (Object):
  - `environmental` (Object): Environmental metrics
  - `social` (Object): Social metrics
  - `governance` (Object): Governance metrics

**Returns:** `Promise<Object>`
```javascript
{
  success: true,
  data: [
    {
      category: "environmental|social|governance",
      priority: "high|medium|low",
      suggestion: "specific action",
      expectedImpact: "expected outcome"
    }
  ],
  aiGenerated: true,
  generatedAt: "2024-01-15T10:30:00.000Z"
}
```

**Example:**
```javascript
const recommendations = await geminiService.generateESGRecommendations({
  environmental: {
    totalWasteReduced: 1000,
    carbonEmissionsAvoided: 500
  },
  social: {
    mealsRedistributed: 500,
    peopleServed: 1000
  },
  governance: {
    complianceRate: 85,
    dataQualityScore: 88
  }
});
```

### `analyzeWastePatterns(historicalData)`

Analyzes waste patterns and predicts future trends.

**Parameters:**
- `historicalData` (Object):
  - `data` (Array): Array of historical data points
  - `kitchenId` (String): Kitchen identifier

**Returns:** `Promise<Object>`
```javascript
{
  success: true,
  data: {
    patterns: [
      {
        period: "daily|weekly|monthly",
        trend: "increasing|decreasing|stable",
        description: "pattern description"
      }
    ],
    predictions: [
      {
        period: "next 7 days|next 30 days",
        predictedWaste: number,
        confidence: "high|medium|low"
      }
    ],
    anomalies: ["anomaly 1", "anomaly 2"],
    recommendations: ["recommendation 1", "recommendation 2"]
  },
  generatedAt: "2024-01-15T10:30:00.000Z"
}
```

**Example:**
```javascript
const patterns = await geminiService.analyzeWastePatterns({
  data: [
    { date: '2024-01-01', wasteAmount: 5.2, mealType: 'lunch' },
    { date: '2024-01-02', wasteAmount: 4.8, mealType: 'dinner' }
  ],
  kitchenId: 'kitchen-123'
});
```

### `generateAnalyticsSummary(aggregatedData)`

Generates an executive summary of analytics data.

**Parameters:**
- `aggregatedData` (Object):
  - `summary` (Object): Aggregated data summary
  - `userId` (String): User identifier

**Returns:** `Promise<Object>`
```javascript
{
  success: true,
  data: {
    summary: "Executive summary text...",
    generatedAt: "2024-01-15T10:30:00.000Z"
  }
}
```

**Example:**
```javascript
const summary = await geminiService.generateAnalyticsSummary({
  summary: {
    totalWaste: 1000,
    avgWastePerDay: 33.3,
    topWasteMealType: 'lunch'
  },
  userId: 'user-123'
});
```

## Error Handling

All functions implement comprehensive error handling with fallback responses:

1. **API Key Missing**: Returns fallback recommendations without making API calls
2. **API Errors**: Logs error details and returns user-friendly fallback messages
3. **Parsing Errors**: Handles malformed JSON responses gracefully
4. **Network Errors**: Provides offline-capable fallback data

### Fallback Response Example

```javascript
{
  success: false,
  fallback: true,
  message: 'AI insights unavailable. Please configure GEMINI_API_KEY.',
  recommendations: [
    'Track daily waste patterns to identify trends',
    'Compare waste levels across different meal types',
    'Review portion sizes during peak waste periods'
  ]
}
```

## Logging

All API calls are logged with comprehensive details:

```javascript
logger.logExternalAPI(
  'gemini',                    // Service name
  'generateWasteInsights',     // Endpoint
  { kitchenId, logCount },     // Request data
  { recommendationCount },     // Response data
  responseTime,                // Response time in ms
  'success'                    // Status
);
```

## Usage in Routes

### Example: Kitchen Analytics Endpoint

```javascript
const geminiService = require('../services/geminiService');

router.get('/analytics/insights', async (req, res) => {
  try {
    // Fetch food logs
    const foodLogs = await FoodLog.find({ 
      kitchenId: req.user.id 
    });
    
    // Generate AI insights
    const insights = await geminiService.generateWasteInsights({
      logs: foodLogs,
      kitchenId: req.user.id,
      startDate: req.query.startDate,
      endDate: req.query.endDate
    });
    
    res.json(insights);
  } catch (error) {
    logger.logError('Error generating insights', { error });
    res.status(500).json({ 
      success: false, 
      message: 'Failed to generate insights' 
    });
  }
});
```

## Testing

### Manual Testing

Run the verification script:
```bash
node verify-gemini-implementation.js
```

Run the manual test script:
```bash
node test-gemini-service.js
```

### Unit Tests

```bash
npm test -- geminiService.test.js
```

## Requirements Satisfied

This implementation satisfies the following requirements:

- **6.1**: Store Gemini API key securely in environment variables
- **6.2**: Initialize Gemini API client with proper authentication
- **6.3**: Send aggregated data to Gemini API for analysis
- **6.4**: Parse and display Gemini API results in readable format
- **6.5**: Log errors and display fallback messages on API failures
- **9.1**: Aggregate kitchen food log data for analytics
- **9.2**: Send data to Gemini API for waste insights
- **9.3**: Display waste reduction recommendations from AI

## Best Practices

1. **Always check availability**: Use `isAvailable()` before making API calls
2. **Handle fallbacks gracefully**: All functions return structured fallback data
3. **Monitor API usage**: Check logs for response times and error rates
4. **Cache responses**: Consider implementing caching for frequently requested insights
5. **Rate limiting**: Implement rate limiting to prevent API quota exhaustion

## Troubleshooting

### API Key Not Working

1. Verify the API key is set in `.env` file
2. Check that the key has proper permissions in Google Cloud Console
3. Ensure the Generative AI API is enabled in your project

### Slow Response Times

1. Check network connectivity
2. Monitor API quota usage
3. Consider implementing response caching
4. Reduce the amount of data sent in prompts

### Parsing Errors

The service automatically handles JSON parsing errors and provides fallback responses. Check logs for details:

```bash
tail -f backend/logs/error.log | grep gemini
```

## Future Enhancements

- Response caching with configurable TTL
- Rate limiting per user/kitchen
- Batch processing for multiple kitchens
- Custom prompt templates
- A/B testing for different prompt strategies
- Integration with analytics cache model

## Support

For issues or questions:
1. Check the logs: `backend/logs/combined.log`
2. Review error logs: `backend/logs/error.log`
3. Verify environment configuration
4. Consult the main README.md for setup instructions
