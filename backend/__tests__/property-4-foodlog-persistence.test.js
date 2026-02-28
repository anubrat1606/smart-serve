/**
 * Property-Based Test: Food Log Round-Trip Persistence
 * Feature: ai-analytics-esg-reporting, Property 4: Food Log Round-Trip Persistence
 * 
 * Validates: Requirements 1.4
 * 
 * Property: For any food log entry, storing it to the database and then 
 * retrieving it must produce an equivalent entry with all fields preserved.
 */

const fc = require('fast-check');
const mongoose = require('mongoose');
const FoodLog = require('../models/FoodLog');

describe('Property 4: Food Log Round-Trip Persistence', () => {
  it('storing and retrieving preserves all fields for any valid food log', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          kitchenId: fc.constant(new mongoose.Types.ObjectId()),
          foodType: fc.string({ minLength: 1, maxLength: 50 }),
          quantityProduced: fc.float({ min: 0.1, max: 1000, noNaN: true }),
          quantityLeftover: fc.float({ min: 0, max: 1000, noNaN: true }),
          mealPeriod: fc.constantFrom('breakfast', 'lunch', 'dinner'),
          timestamp: fc.date({ min: new Date('2020-01-01'), max: new Date() }),
          specialEvent: fc.option(fc.constantFrom('holiday', 'conference', 'festival'), { nil: null }),
        }),
        async (foodLogData) => {
          // Ensure leftover <= produced (business rule)
          if (foodLogData.quantityLeftover > foodLogData.quantityProduced) {
            foodLogData.quantityLeftover = foodLogData.quantityProduced * 0.5;
          }
          
          // Store the food log
          const saved = await FoodLog.create(foodLogData);
          
          // Retrieve the food log
          const retrieved = await FoodLog.findById(saved._id);
          
          // Verify all fields are preserved
          expect(retrieved).toBeTruthy();
          expect(retrieved.kitchenId.toString()).toBe(foodLogData.kitchenId.toString());
          expect(retrieved.foodType).toBe(foodLogData.foodType);
          expect(retrieved.quantityProduced).toBeCloseTo(foodLogData.quantityProduced, 2);
          expect(retrieved.quantityLeftover).toBeCloseTo(foodLogData.quantityLeftover, 2);
          expect(retrieved.mealPeriod).toBe(foodLogData.mealPeriod);
          
          // Verify timestamp is preserved (within 1 second tolerance for date conversion)
          const timeDiff = Math.abs(retrieved.timestamp.getTime() - foodLogData.timestamp.getTime());
          expect(timeDiff).toBeLessThan(1000);
          
          // Verify optional fields
          if (foodLogData.specialEvent !== null) {
            expect(retrieved.specialEvent).toBe(foodLogData.specialEvent);
          }
          
          // Verify calculated fields exist (added by migration)
          expect(retrieved.wastePercentage).toBeDefined();
          expect(retrieved.carbonImpact).toBeDefined();
          expect(retrieved.emissionFactor).toBeDefined();
          expect(retrieved.flaggedForReview).toBeDefined();
          expect(retrieved.anomalyDetected).toBeDefined();
        }
      ),
      { numRuns: 100 }
    );
  });

  it('preserves analytics fields when explicitly set', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          kitchenId: fc.constant(new mongoose.Types.ObjectId()),
          foodType: fc.string({ minLength: 1, maxLength: 50 }),
          quantityProduced: fc.float({ min: 0.1, max: 1000, noNaN: true }),
          quantityLeftover: fc.float({ min: 0, max: 1000, noNaN: true }),
          mealPeriod: fc.constantFrom('breakfast', 'lunch', 'dinner'),
          wastePercentage: fc.float({ min: 0, max: 100, noNaN: true }),
          carbonImpact: fc.float({ min: 0, max: 100, noNaN: true }),
          emissionFactor: fc.float({ min: 0.1, max: 30, noNaN: true }),
          flaggedForReview: fc.boolean(),
          anomalyDetected: fc.boolean(),
          anomalySeverity: fc.option(fc.constantFrom('low', 'medium', 'high'), { nil: null }),
        }),
        async (foodLogData) => {
          // Ensure leftover <= produced
          if (foodLogData.quantityLeftover > foodLogData.quantityProduced) {
            foodLogData.quantityLeftover = foodLogData.quantityProduced * 0.5;
          }
          
          // Store
          const saved = await FoodLog.create(foodLogData);
          
          // Retrieve
          const retrieved = await FoodLog.findById(saved._id);
          
          // Verify analytics fields are preserved
          expect(retrieved.wastePercentage).toBeCloseTo(foodLogData.wastePercentage, 2);
          expect(retrieved.carbonImpact).toBeCloseTo(foodLogData.carbonImpact, 2);
          expect(retrieved.emissionFactor).toBeCloseTo(foodLogData.emissionFactor, 2);
          expect(retrieved.flaggedForReview).toBe(foodLogData.flaggedForReview);
          expect(retrieved.anomalyDetected).toBe(foodLogData.anomalyDetected);
          
          if (foodLogData.anomalySeverity !== null) {
            expect(retrieved.anomalySeverity).toBe(foodLogData.anomalySeverity);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('preserves prediction fields when set', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          kitchenId: fc.constant(new mongoose.Types.ObjectId()),
          foodType: fc.string({ minLength: 1, maxLength: 50 }),
          quantityProduced: fc.float({ min: 0.1, max: 1000, noNaN: true }),
          quantityLeftover: fc.float({ min: 0, max: 1000, noNaN: true }),
          mealPeriod: fc.constantFrom('breakfast', 'lunch', 'dinner'),
          predictedQuantity: fc.option(fc.float({ min: 0.1, max: 1000, noNaN: true }), { nil: null }),
          predictionAccuracy: fc.option(fc.float({ min: -100, max: 100, noNaN: true }), { nil: null }),
        }),
        async (foodLogData) => {
          // Ensure leftover <= produced
          if (foodLogData.quantityLeftover > foodLogData.quantityProduced) {
            foodLogData.quantityLeftover = foodLogData.quantityProduced * 0.5;
          }
          
          // Store
          const saved = await FoodLog.create(foodLogData);
          
          // Retrieve
          const retrieved = await FoodLog.findById(saved._id);
          
          // Verify prediction fields are preserved
          if (foodLogData.predictedQuantity !== null) {
            expect(retrieved.predictedQuantity).toBeCloseTo(foodLogData.predictedQuantity, 2);
          }
          
          if (foodLogData.predictionAccuracy !== null) {
            expect(retrieved.predictionAccuracy).toBeCloseTo(foodLogData.predictionAccuracy, 2);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
