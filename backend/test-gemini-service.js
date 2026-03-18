/**
 * Manual test script for Gemini Service
 * Run with: node test-gemini-service.js
 */

require('dotenv').config();
const geminiService = require('./services/geminiService');

async function testGeminiService() {
  console.log('=== Testing Gemini Service ===\n');
  
  // Test 1: Check availability
  console.log('1. Checking service availability...');
  const available = geminiService.isAvailable();
  console.log(`   Service available: ${available}`);
  console.log(`   API Key configured: ${process.env.GEMINI_API_KEY ? 'Yes' : 'No'}\n`);
  
  // Test 2: Generate waste insights
  console.log('2. Testing generateWasteInsights...');
  const foodLogData = {
    logs: [
      { mealType: 'lunch', wasteAmount: 5.2, date: '2024-01-01' },
      { mealType: 'dinner', wasteAmount: 3.8, date: '2024-01-01' },
      { mealType: 'lunch', wasteAmount: 4.5, date: '2024-01-02' },
      { mealType: 'breakfast', wasteAmount: 2.1, date: '2024-01-02' }
    ],
    kitchenId: 'test-kitchen-123',
    startDate: '2024-01-01',
    endDate: '2024-01-31'
  };
  
  try {
    const insights = await geminiService.generateWasteInsights(foodLogData);
    console.log(`   Success: ${insights.success}`);
    console.log(`   Fallback: ${insights.fallback || false}`);
    if (insights.success && insights.data) {
      console.log(`   Recommendations: ${insights.data.recommendations?.length || 0}`);
    } else if (insights.recommendations) {
      console.log(`   Fallback recommendations: ${insights.recommendations.length}`);
    }
    console.log();
  } catch (error) {
    console.error(`   Error: ${error.message}\n`);
  }
  
  // Test 3: Generate ESG recommendations
  console.log('3. Testing generateESGRecommendations...');
  const esgMetrics = {
    environmental: {
      totalWasteReduced: 1000,
      carbonEmissionsAvoided: 500,
      biogasEnergyGenerated: 200,
      waterSaved: 5000
    },
    social: {
      mealsRedistributed: 500,
      peopleServed: 1000,
      ngoPartnerships: 5,
      communitiesReached: 10
    },
    governance: {
      complianceRate: 85,
      auditCompletion: 90,
      dataQualityScore: 88,
      averageResponseTime: 2.5
    }
  };
  
  try {
    const recommendations = await geminiService.generateESGRecommendations(esgMetrics);
    console.log(`   Success: ${recommendations.success}`);
    console.log(`   Fallback: ${recommendations.fallback || false}`);
    if (recommendations.success && recommendations.data) {
      console.log(`   Recommendations: ${recommendations.data.length}`);
    } else if (recommendations.recommendations) {
      console.log(`   Fallback recommendations: ${recommendations.recommendations.length}`);
    }
    console.log();
  } catch (error) {
    console.error(`   Error: ${error.message}\n`);
  }
  
  // Test 4: Analyze waste patterns
  console.log('4. Testing analyzeWastePatterns...');
  const historicalData = {
    data: [
      { date: '2024-01-01', wasteAmount: 5.2, mealType: 'lunch' },
      { date: '2024-01-02', wasteAmount: 4.8, mealType: 'dinner' },
      { date: '2024-01-03', wasteAmount: 6.1, mealType: 'lunch' },
      { date: '2024-01-04', wasteAmount: 3.9, mealType: 'breakfast' }
    ],
    kitchenId: 'test-kitchen-123'
  };
  
  try {
    const patterns = await geminiService.analyzeWastePatterns(historicalData);
    console.log(`   Success: ${patterns.success}`);
    console.log(`   Fallback: ${patterns.fallback || false}`);
    if (patterns.success && patterns.data) {
      console.log(`   Patterns found: ${patterns.data.patterns?.length || 0}`);
    }
    console.log();
  } catch (error) {
    console.error(`   Error: ${error.message}\n`);
  }
  
  // Test 5: Generate analytics summary
  console.log('5. Testing generateAnalyticsSummary...');
  const aggregatedData = {
    summary: {
      totalWaste: 1000,
      avgWastePerDay: 33.3,
      topWasteMealType: 'lunch',
      wasteReductionRate: 15
    },
    userId: 'test-user-123'
  };
  
  try {
    const summary = await geminiService.generateAnalyticsSummary(aggregatedData);
    console.log(`   Success: ${summary.success}`);
    console.log(`   Fallback: ${summary.fallback || false}`);
    if (summary.success && summary.data) {
      console.log(`   Summary length: ${summary.data.summary?.length || 0} characters`);
    }
    console.log();
  } catch (error) {
    console.error(`   Error: ${error.message}\n`);
  }
  
  console.log('=== All tests completed ===');
}

// Run tests
testGeminiService().catch(console.error);
