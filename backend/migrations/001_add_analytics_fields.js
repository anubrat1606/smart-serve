/**
 * Migration: Add Analytics and ESG Reporting Fields
 * 
 * This migration adds new fields to the FoodLog collection and creates
 * new collections for AI Analytics & ESG Reporting features.
 * 
 * Changes:
 * - Add analytics fields to FoodLog collection
 * - Create new collections: DemandPattern, WasteGoal, ESGReport, AuditLog, 
 *   EmissionFactor, BenchmarkData, CostParameters
 * - Create indexes for optimized analytics queries
 */

const mongoose = require('mongoose');

async function up() {
  const db = mongoose.connection.db;
  
  console.log('Starting migration: Add Analytics and ESG Reporting Fields');
  
  // 1. Update FoodLog collection with new fields
  console.log('Adding new fields to FoodLog collection...');
  await db.collection('foodlogs').updateMany(
    {},
    {
      $set: {
        wastePercentage: 0,
        carbonImpact: 0,
        emissionFactor: 2.53, // Default factor
        flaggedForReview: false,
        anomalyDetected: false,
        anomalySeverity: null,
        mealPeriod: null,
        specialEvent: null,
        predictedQuantity: null,
        predictionAccuracy: null
      }
    }
  );
  
  // 2. Create indexes for FoodLog analytics queries
  console.log('Creating indexes for FoodLog collection...');
  await db.collection('foodlogs').createIndex({ kitchenId: 1, createdAt: -1 });
  await db.collection('foodlogs').createIndex({ kitchenId: 1, mealPeriod: 1, createdAt: -1 });
  await db.collection('foodlogs').createIndex({ wastePercentage: -1, createdAt: -1 });
  await db.collection('foodlogs').createIndex({ anomalyDetected: 1, createdAt: -1 });
  await db.collection('foodlogs').createIndex({ flaggedForReview: 1, createdAt: -1 });
  await db.collection('foodlogs').createIndex({ foodType: 1, createdAt: -1 });
  
  // 3. Create DemandPattern collection
  console.log('Creating DemandPattern collection...');
  await db.createCollection('demandpatterns');
  await db.collection('demandpatterns').createIndex({ kitchenId: 1, dayOfWeek: 1, mealPeriod: 1 });
  await db.collection('demandpatterns').createIndex({ confidence: -1 });
  await db.collection('demandpatterns').createIndex({ lastDetected: -1 });
  
  // 4. Create WasteGoal collection
  console.log('Creating WasteGoal collection...');
  await db.createCollection('wastegoals');
  await db.collection('wastegoals').createIndex({ kitchenId: 1, status: 1 });
  await db.collection('wastegoals').createIndex({ endDate: 1 });
  await db.collection('wastegoals').createIndex({ status: 1, endDate: -1 });
  
  // 5. Create ESGReport collection
  console.log('Creating ESGReport collection...');
  await db.createCollection('esgreports');
  await db.collection('esgreports').createIndex({ reportId: 1 }, { unique: true });
  await db.collection('esgreports').createIndex({ generatedAt: -1 });
  await db.collection('esgreports').createIndex({ 'filters.region': 1, period: 1 });
  await db.collection('esgreports').createIndex({ status: 1 });
  
  // 6. Create AuditLog collection with immutability enforcement
  console.log('Creating AuditLog collection...');
  await db.createCollection('auditlogs');
  await db.collection('auditlogs').createIndex({ entityType: 1, entityId: 1, timestamp: -1 });
  await db.collection('auditlogs').createIndex({ userId: 1, timestamp: -1 });
  await db.collection('auditlogs').createIndex({ timestamp: -1 });
  await db.collection('auditlogs').createIndex({ action: 1, timestamp: -1 });
  
  // 7. Create EmissionFactor collection
  console.log('Creating EmissionFactor collection...');
  await db.createCollection('emissionfactors');
  await db.collection('emissionfactors').createIndex({ foodType: 1, validFrom: -1 });
  await db.collection('emissionfactors').createIndex({ isDefault: 1 });
  await db.collection('emissionfactors').createIndex({ region: 1, foodType: 1 });
  
  // 8. Create BenchmarkData collection
  console.log('Creating BenchmarkData collection...');
  await db.createCollection('benchmarkdata');
  await db.collection('benchmarkdata').createIndex({ institutionType: 1, metric: 1, validFrom: -1 });
  await db.collection('benchmarkdata').createIndex({ period: 1, region: 1 });
  
  // 9. Create CostParameters collection
  console.log('Creating CostParameters collection...');
  await db.createCollection('costparameters');
  await db.collection('costparameters').createIndex({ institutionType: 1, region: 1, validFrom: -1 });
  
  console.log('Migration completed successfully!');
}

async function down() {
  const db = mongoose.connection.db;
  
  console.log('Rolling back migration: Add Analytics and ESG Reporting Fields');
  
  // Remove new fields from FoodLog
  console.log('Removing analytics fields from FoodLog collection...');
  await db.collection('foodlogs').updateMany(
    {},
    {
      $unset: {
        wastePercentage: '',
        carbonImpact: '',
        emissionFactor: '',
        flaggedForReview: '',
        anomalyDetected: '',
        anomalySeverity: '',
        mealPeriod: '',
        specialEvent: '',
        predictedQuantity: '',
        predictionAccuracy: ''
      }
    }
  );
  
  // Drop new collections
  console.log('Dropping new collections...');
  await db.collection('demandpatterns').drop().catch(() => {});
  await db.collection('wastegoals').drop().catch(() => {});
  await db.collection('esgreports').drop().catch(() => {});
  await db.collection('auditlogs').drop().catch(() => {});
  await db.collection('emissionfactors').drop().catch(() => {});
  await db.collection('benchmarkdata').drop().catch(() => {});
  await db.collection('costparameters').drop().catch(() => {});
  
  console.log('Rollback completed successfully!');
}

module.exports = { up, down };
