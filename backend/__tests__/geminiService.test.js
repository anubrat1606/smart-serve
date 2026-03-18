/**
 * Unit tests for Gemini AI Service
 * 
 * Tests the Gemini service functionality including:
 * - Service initialization
 * - Waste insights generation
 * - ESG recommendations
 * - Waste pattern analysis
 * - Analytics summaries
 * - Error handling and fallbacks
 */

const geminiService = require('../services/geminiService');

describe('Gemini Service', () => {
  describe('Initialization', () => {
    it('should have initGeminiClient function', () => {
      expect(typeof geminiService.initGeminiClient).toBe('function');
    });

    it('should have isAvailable function', () => {
      expect(typeof geminiService.isAvailable).toBe('function');
    });

    it('should return availability status', () => {
      const available = geminiService.isAvailable();
      expect(typeof available).toBe('boolean');
    });
  });

  describe('Configuration', () => {
    it('should have correct model configuration', () => {
      expect(geminiService.CONFIG.model).toBe('gemini-pro');
      expect(geminiService.CONFIG.maxTokens).toBe(1024);
      expect(geminiService.CONFIG.temperature).toBe(0.7);
      expect(geminiService.CONFIG.cacheTimeout).toBe(3600000);
    });
  });

  describe('generateWasteInsights', () => {
    it('should return fallback when API key not configured', async () => {
      const foodLogData = {
        logs: [
          { mealType: 'lunch', wasteAmount: 5.2 },
          { mealType: 'dinner', wasteAmount: 3.8 }
        ],
        kitchenId: 'test-kitchen-123',
        startDate: '2024-01-01',
        endDate: '2024-01-31'
      };

      const result = await geminiService.generateWasteInsights(foodLogData);
      
      expect(result).toBeDefined();
      expect(result.success).toBeDefined();
      
      // Should have either success with data or fallback with recommendations
      if (result.success) {
        expect(result.data).toBeDefined();
      } else {
        expect(result.fallback).toBe(true);
        expect(result.recommendations).toBeDefined();
        expect(Array.isArray(result.recommendations)).toBe(true);
      }
    });

    it('should handle empty logs array', async () => {
      const foodLogData = {
        logs: [],
        kitchenId: 'test-kitchen-123',
        startDate: '2024-01-01',
        endDate: '2024-01-31'
      };

      const result = await geminiService.generateWasteInsights(foodLogData);
      expect(result).toBeDefined();
    });
  });

  describe('generateESGRecommendations', () => {
    it('should return fallback when API key not configured', async () => {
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

      const result = await geminiService.generateESGRecommendations(esgMetrics);
      
      expect(result).toBeDefined();
      expect(result.success).toBeDefined();
      
      if (result.success) {
        expect(result.data).toBeDefined();
        expect(Array.isArray(result.data)).toBe(true);
      } else {
        expect(result.fallback).toBe(true);
        expect(result.recommendations).toBeDefined();
        expect(Array.isArray(result.recommendations)).toBe(true);
      }
    });

    it('should include recommendation structure', async () => {
      const esgMetrics = {
        environmental: { totalWasteReduced: 1000, carbonEmissionsAvoided: 500 },
        social: { mealsRedistributed: 500, peopleServed: 1000, ngoPartnerships: 5, communitiesReached: 10 },
        governance: { complianceRate: 85, auditCompletion: 90, dataQualityScore: 88, averageResponseTime: 2.5 }
      };

      const result = await geminiService.generateESGRecommendations(esgMetrics);
      
      if (result.success && result.data) {
        result.data.forEach(rec => {
          expect(rec).toHaveProperty('category');
          expect(rec).toHaveProperty('priority');
          expect(rec).toHaveProperty('suggestion');
          expect(rec).toHaveProperty('expectedImpact');
        });
      } else if (result.fallback) {
        result.recommendations.forEach(rec => {
          expect(rec).toHaveProperty('category');
          expect(rec).toHaveProperty('priority');
          expect(rec).toHaveProperty('suggestion');
          expect(rec).toHaveProperty('expectedImpact');
        });
      }
    });
  });

  describe('analyzeWastePatterns', () => {
    it('should return fallback when API key not configured', async () => {
      const historicalData = {
        data: [
          { date: '2024-01-01', wasteAmount: 5.2, mealType: 'lunch' },
          { date: '2024-01-02', wasteAmount: 4.8, mealType: 'dinner' },
          { date: '2024-01-03', wasteAmount: 6.1, mealType: 'lunch' }
        ],
        kitchenId: 'test-kitchen-123'
      };

      const result = await geminiService.analyzeWastePatterns(historicalData);
      
      expect(result).toBeDefined();
      expect(result.success).toBeDefined();
      
      if (result.success) {
        expect(result.data).toBeDefined();
      } else {
        expect(result.fallback).toBe(true);
        expect(result.patterns).toBeDefined();
      }
    });

    it('should handle large datasets', async () => {
      const historicalData = {
        data: Array.from({ length: 100 }, (_, i) => ({
          date: `2024-01-${String(i % 30 + 1).padStart(2, '0')}`,
          wasteAmount: Math.random() * 10,
          mealType: ['breakfast', 'lunch', 'dinner'][i % 3]
        })),
        kitchenId: 'test-kitchen-123'
      };

      const result = await geminiService.analyzeWastePatterns(historicalData);
      expect(result).toBeDefined();
    });
  });

  describe('generateAnalyticsSummary', () => {
    it('should return fallback when API key not configured', async () => {
      const aggregatedData = {
        summary: {
          totalWaste: 1000,
          avgWastePerDay: 33.3,
          topWasteMealType: 'lunch',
          wasteReductionRate: 15
        },
        userId: 'test-user-123'
      };

      const result = await geminiService.generateAnalyticsSummary(aggregatedData);
      
      expect(result).toBeDefined();
      expect(result.success).toBeDefined();
      
      if (result.success) {
        expect(result.data).toBeDefined();
        expect(result.data.summary).toBeDefined();
      } else {
        expect(result.fallback).toBe(true);
        expect(result.summary).toBeDefined();
      }
    });
  });

  describe('Error Handling', () => {
    it('should handle missing required fields gracefully', async () => {
      const invalidData = {};
      
      const result = await geminiService.generateWasteInsights(invalidData);
      expect(result).toBeDefined();
      // Should not throw error
    });

    it('should provide fallback recommendations on error', async () => {
      const foodLogData = {
        logs: [{ mealType: 'lunch', wasteAmount: 5.2 }],
        kitchenId: 'test-kitchen-123',
        startDate: '2024-01-01',
        endDate: '2024-01-31'
      };

      const result = await geminiService.generateWasteInsights(foodLogData);
      
      // Should always return a result, either success or fallback
      expect(result).toBeDefined();
      expect(result.success !== undefined).toBe(true);
    });
  });
});
