const { GoogleGenerativeAI } = require('@google/generative-ai');
const logger = require('./loggerService');

/**
 * Gemini AI Service
 * 
 * Integrates Google Gemini API for smart analytics and ESG insights.
 * Provides AI-powered recommendations for:
 * - Kitchen waste reduction
 * - ESG compliance improvements
 * - Waste pattern analysis
 * - Analytics summaries
 * 
 * Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 9.1, 9.2, 9.3
 */

// Configuration
const CONFIG = {
  model: 'gemini-pro',
  maxTokens: 1024,
  temperature: 0.7,
  cacheTimeout: 3600000 // 1 hour in milliseconds
};

// Initialize Gemini client
let genAI = null;
let model = null;

/**
 * Initialize Gemini client with API key
 * @returns {boolean} - True if initialization successful
 */
function initGeminiClient() {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    
    if (!apiKey) {
      logger.warn('Gemini API key not configured. AI features will be disabled.');
      return false;
    }
    
    genAI = new GoogleGenerativeAI(apiKey);
    model = genAI.getGenerativeModel({ 
      model: CONFIG.model,
      generationConfig: {
        maxOutputTokens: CONFIG.maxTokens,
        temperature: CONFIG.temperature,
      }
    });
    
    logger.info('Gemini AI client initialized successfully');
    return true;
  } catch (error) {
    logger.logError('Failed to initialize Gemini client', {
      error: error.message,
      stack: error.stack
    });
    return false;
  }
}

/**
 * Check if Gemini service is available
 * @returns {boolean}
 */
function isAvailable() {
  return model !== null;
}

/**
 * Generate waste reduction insights for kitchens
 * @param {Object} foodLogData - Kitchen food log data
 * @param {Array} foodLogData.logs - Array of food log entries
 * @param {string} foodLogData.kitchenId - Kitchen identifier
 * @param {Date} foodLogData.startDate - Analysis start date
 * @param {Date} foodLogData.endDate - Analysis end date
 * @param {string} userId - User ID for logging (optional)
 * @returns {Promise<Object>} - Waste insights and recommendations
 */
async function generateWasteInsights(foodLogData, userId = null) {
  const startTime = Date.now();
  
  try {
    if (!isAvailable()) {
      return {
        success: false,
        fallback: true,
        message: 'AI insights unavailable. Please configure GEMINI_API_KEY.',
        recommendations: [
          'Track daily waste patterns to identify trends',
          'Compare waste levels across different meal types',
          'Review portion sizes during peak waste periods',
          'Implement feedback loops with kitchen staff'
        ]
      };
    }
    
    // Prepare data summary for AI
    const totalWaste = foodLogData.logs.reduce((sum, log) => sum + (log.wasteAmount || 0), 0);
    const avgWaste = totalWaste / foodLogData.logs.length;
    const mealTypes = {};
    
    foodLogData.logs.forEach(log => {
      const mealType = log.mealType || 'unknown';
      if (!mealTypes[mealType]) {
        mealTypes[mealType] = { count: 0, totalWaste: 0 };
      }
      mealTypes[mealType].count++;
      mealTypes[mealType].totalWaste += log.wasteAmount || 0;
    });
    
    const prompt = `As a food waste management expert, analyze this kitchen's waste data and provide actionable recommendations:

Kitchen Data Summary:
- Total waste: ${totalWaste.toFixed(2)} kg
- Average waste per meal: ${avgWaste.toFixed(2)} kg
- Number of meals: ${foodLogData.logs.length}
- Date range: ${foodLogData.startDate} to ${foodLogData.endDate}
- Waste by meal type: ${JSON.stringify(mealTypes, null, 2)}

Please provide:
1. 3-5 specific, actionable recommendations to reduce waste
2. Identify the highest waste meal types and suggest improvements
3. Suggest optimal portion sizes or preparation adjustments
4. Recommend timing or scheduling changes if applicable

Format your response as a JSON object with this structure:
{
  "recommendations": ["recommendation 1", "recommendation 2", ...],
  "highWasteAreas": ["area 1", "area 2", ...],
  "portionSuggestions": "suggestion text",
  "timingRecommendations": "timing text"
}`;
    
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    // Extract token usage if available
    const tokensUsed = response.usageMetadata?.totalTokenCount || null;
    
    // Parse JSON response
    let insights;
    try {
      // Extract JSON from markdown code blocks if present
      const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/```\n([\s\S]*?)\n```/);
      const jsonText = jsonMatch ? jsonMatch[1] : text;
      insights = JSON.parse(jsonText);
    } catch (parseError) {
      // If parsing fails, create structured response from text
      insights = {
        recommendations: text.split('\n').filter(line => line.trim().length > 0).slice(0, 5),
        highWasteAreas: [],
        portionSuggestions: 'Review portion sizes based on consumption patterns',
        timingRecommendations: 'Monitor waste trends over time'
      };
    }
    
    const responseTime = Date.now() - startTime;
    
    logger.logExternalAPI(
      'gemini',
      'generateWasteInsights',
      { kitchenId: foodLogData.kitchenId, logCount: foodLogData.logs.length },
      { recommendationCount: insights.recommendations?.length || 0 },
      responseTime,
      'success',
      userId,
      tokensUsed
    );
    
    return {
      success: true,
      data: insights,
      generatedAt: new Date().toISOString()
    };
    
  } catch (error) {
    const responseTime = Date.now() - startTime;
    
    logger.logError('Gemini API error in generateWasteInsights', {
      error: error.message,
      stack: error.stack,
      kitchenId: foodLogData.kitchenId
    });
    
    logger.logExternalAPI(
      'gemini',
      'generateWasteInsights',
      { kitchenId: foodLogData.kitchenId },
      { error: error.message },
      responseTime,
      'error',
      userId,
      null
    );
    
    return {
      success: false,
      fallback: true,
      message: 'Unable to generate AI insights. Please try again later.',
      recommendations: [
        'Monitor waste patterns manually',
        'Compare current waste levels to historical averages',
        'Consult with kitchen staff about portion sizes',
        'Review meal planning processes'
      ]
    };
  }
}

/**
 * Generate ESG compliance recommendations
 * @param {Object} esgMetrics - Current ESG metrics
 * @param {Object} esgMetrics.environmental - Environmental metrics
 * @param {Object} esgMetrics.social - Social metrics
 * @param {Object} esgMetrics.governance - Governance metrics
 * @param {string} userId - User ID for logging (optional)
 * @returns {Promise<Object>} - ESG recommendations
 */
async function generateESGRecommendations(esgMetrics, userId = null) {
  const startTime = Date.now();
  
  try {
    if (!isAvailable()) {
      return {
        success: false,
        fallback: true,
        message: 'AI recommendations unavailable. Please configure GEMINI_API_KEY.',
        recommendations: [
          {
            category: 'environmental',
            priority: 'medium',
            suggestion: 'Increase waste diversion rates through better sorting',
            expectedImpact: 'Moderate improvement in environmental metrics'
          },
          {
            category: 'social',
            priority: 'medium',
            suggestion: 'Expand partnerships with local NGOs',
            expectedImpact: 'Increased community reach'
          },
          {
            category: 'governance',
            priority: 'high',
            suggestion: 'Improve data quality through regular audits',
            expectedImpact: 'Better compliance tracking'
          }
        ]
      };
    }
    
    const prompt = `As an ESG compliance expert, analyze these metrics and provide recommendations:

Environmental Metrics:
- Total waste reduced: ${esgMetrics.environmental.totalWasteReduced} kg
- Carbon emissions avoided: ${esgMetrics.environmental.carbonEmissionsAvoided} kg CO2
- Biogas energy generated: ${esgMetrics.environmental.biogasEnergyGenerated || 0} kWh
- Water saved: ${esgMetrics.environmental.waterSaved || 0} liters

Social Metrics:
- Meals redistributed: ${esgMetrics.social.mealsRedistributed}
- People served: ${esgMetrics.social.peopleServed}
- NGO partnerships: ${esgMetrics.social.ngoPartnerships}
- Communities reached: ${esgMetrics.social.communitiesReached}

Governance Metrics:
- Compliance rate: ${esgMetrics.governance.complianceRate}%
- Audit completion: ${esgMetrics.governance.auditCompletion}%
- Data quality score: ${esgMetrics.governance.dataQualityScore}%
- Average response time: ${esgMetrics.governance.averageResponseTime} hours

Provide 4-6 specific recommendations to improve ESG performance. Format as JSON:
{
  "recommendations": [
    {
      "category": "environmental|social|governance",
      "priority": "high|medium|low",
      "suggestion": "specific action",
      "expectedImpact": "expected outcome"
    }
  ]
}`;
    
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    // Extract token usage if available
    const tokensUsed = response.usageMetadata?.totalTokenCount || null;
    
    // Parse JSON response
    let recommendations;
    try {
      const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/```\n([\s\S]*?)\n```/);
      const jsonText = jsonMatch ? jsonMatch[1] : text;
      recommendations = JSON.parse(jsonText);
    } catch (parseError) {
      // Fallback parsing
      recommendations = {
        recommendations: [
          {
            category: 'general',
            priority: 'medium',
            suggestion: text.substring(0, 200),
            expectedImpact: 'Improved ESG performance'
          }
        ]
      };
    }
    
    const responseTime = Date.now() - startTime;
    
    logger.logExternalAPI(
      'gemini',
      'generateESGRecommendations',
      { complianceRate: esgMetrics.governance.complianceRate },
      { recommendationCount: recommendations.recommendations?.length || 0 },
      responseTime,
      'success',
      userId,
      tokensUsed
    );
    
    return {
      success: true,
      data: recommendations.recommendations,
      aiGenerated: true,
      generatedAt: new Date().toISOString()
    };
    
  } catch (error) {
    const responseTime = Date.now() - startTime;
    
    logger.logError('Gemini API error in generateESGRecommendations', {
      error: error.message,
      stack: error.stack
    });
    
    logger.logExternalAPI(
      'gemini',
      'generateESGRecommendations',
      {},
      { error: error.message },
      responseTime,
      'error',
      userId,
      null
    );
    
    return {
      success: false,
      fallback: true,
      message: 'Unable to generate AI recommendations. Please try again later.',
      recommendations: [
        {
          category: 'environmental',
          priority: 'medium',
          suggestion: 'Focus on increasing waste diversion rates',
          expectedImpact: 'Reduced environmental impact'
        },
        {
          category: 'governance',
          priority: 'high',
          suggestion: 'Improve data collection and reporting processes',
          expectedImpact: 'Better compliance tracking'
        }
      ]
    };
  }
}

/**
 * Analyze waste patterns and predict trends
 * @param {Object} historicalData - Historical waste data
 * @param {Array} historicalData.data - Array of historical data points
 * @param {string} historicalData.kitchenId - Kitchen identifier
 * @param {string} userId - User ID for logging (optional)
 * @returns {Promise<Object>} - Waste pattern analysis and predictions
 */
async function analyzeWastePatterns(historicalData, userId = null) {
  const startTime = Date.now();
  
  try {
    if (!isAvailable()) {
      return {
        success: false,
        fallback: true,
        message: 'AI analysis unavailable. Please configure GEMINI_API_KEY.',
        patterns: [
          {
            period: 'weekly',
            trend: 'stable',
            description: 'Manual analysis required'
          }
        ]
      };
    }
    
    // Prepare data summary
    const dataPoints = historicalData.data.map(d => ({
      date: d.date,
      waste: d.wasteAmount,
      mealType: d.mealType
    }));
    
    const prompt = `As a data analyst, analyze this waste pattern data and identify trends:

Historical Waste Data (${dataPoints.length} data points):
${JSON.stringify(dataPoints.slice(0, 50), null, 2)}

Analyze and provide:
1. Identify weekly/monthly patterns
2. Predict waste trends for the next 30 days
3. Identify anomalies or unusual patterns
4. Suggest optimal times for waste reduction efforts

Format as JSON:
{
  "patterns": [
    {
      "period": "daily|weekly|monthly",
      "trend": "increasing|decreasing|stable",
      "description": "pattern description"
    }
  ],
  "predictions": [
    {
      "period": "next 7 days|next 30 days",
      "predictedWaste": number,
      "confidence": "high|medium|low"
    }
  ],
  "anomalies": ["anomaly 1", "anomaly 2"],
  "recommendations": ["recommendation 1", "recommendation 2"]
}`;
    
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    // Extract token usage if available
    const tokensUsed = response.usageMetadata?.totalTokenCount || null;
    
    // Parse JSON response
    let analysis;
    try {
      const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/```\n([\s\S]*?)\n```/);
      const jsonText = jsonMatch ? jsonMatch[1] : text;
      analysis = JSON.parse(jsonText);
    } catch (parseError) {
      analysis = {
        patterns: [{ period: 'general', trend: 'stable', description: text.substring(0, 200) }],
        predictions: [],
        anomalies: [],
        recommendations: []
      };
    }
    
    const responseTime = Date.now() - startTime;
    
    logger.logExternalAPI(
      'gemini',
      'analyzeWastePatterns',
      { kitchenId: historicalData.kitchenId, dataPoints: dataPoints.length },
      { patternCount: analysis.patterns?.length || 0 },
      responseTime,
      'success',
      userId,
      tokensUsed
    );
    
    return {
      success: true,
      data: analysis,
      generatedAt: new Date().toISOString()
    };
    
  } catch (error) {
    const responseTime = Date.now() - startTime;
    
    logger.logError('Gemini API error in analyzeWastePatterns', {
      error: error.message,
      stack: error.stack
    });
    
    logger.logExternalAPI(
      'gemini',
      'analyzeWastePatterns',
      { kitchenId: historicalData.kitchenId },
      { error: error.message },
      responseTime,
      'error',
      userId,
      null
    );
    
    return {
      success: false,
      fallback: true,
      message: 'Unable to analyze patterns. Please try again later.',
      patterns: []
    };
  }
}

/**
 * Generate analytics summary for dashboard
 * @param {Object} aggregatedData - Aggregated analytics data
 * @param {Object} aggregatedData.summary - Data summary
 * @param {string} aggregatedData.userId - User identifier
 * @param {string} userId - User ID for logging (optional)
 * @returns {Promise<Object>} - Analytics summary
 */
async function generateAnalyticsSummary(aggregatedData, userId = null) {
  const startTime = Date.now();
  
  try {
    if (!isAvailable()) {
      return {
        success: false,
        fallback: true,
        message: 'AI summary unavailable. Please configure GEMINI_API_KEY.',
        summary: 'Manual review of analytics data recommended.'
      };
    }
    
    const prompt = `As a food waste analyst, create a concise executive summary of this data:

Analytics Data:
${JSON.stringify(aggregatedData.summary, null, 2)}

Provide a brief 2-3 paragraph summary highlighting:
1. Key performance indicators
2. Notable trends or changes
3. Areas requiring attention
4. Overall performance assessment

Keep the summary concise and actionable.`;
    
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    // Extract token usage if available
    const tokensUsed = response.usageMetadata?.totalTokenCount || null;
    
    const responseTime = Date.now() - startTime;
    
    logger.logExternalAPI(
      'gemini',
      'generateAnalyticsSummary',
      { userId: aggregatedData.userId },
      { summaryLength: text.length },
      responseTime,
      'success',
      userId,
      tokensUsed
    );
    
    return {
      success: true,
      data: {
        summary: text,
        generatedAt: new Date().toISOString()
      }
    };
    
  } catch (error) {
    const responseTime = Date.now() - startTime;
    
    logger.logError('Gemini API error in generateAnalyticsSummary', {
      error: error.message,
      stack: error.stack
    });
    
    logger.logExternalAPI(
      'gemini',
      'generateAnalyticsSummary',
      { userId: aggregatedData.userId },
      { error: error.message },
      responseTime,
      'error',
      userId,
      null
    );
    
    return {
      success: false,
      fallback: true,
      message: 'Unable to generate summary. Please try again later.',
      summary: 'Analytics data available for manual review.'
    };
  }
}

// Initialize on module load
initGeminiClient();

module.exports = {
  initGeminiClient,
  isAvailable,
  generateWasteInsights,
  generateESGRecommendations,
  analyzeWastePatterns,
  generateAnalyticsSummary,
  CONFIG
};
