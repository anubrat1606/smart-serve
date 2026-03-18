/**
 * Test script for ESG Dashboard data generation
 * Tests the ESG Reporter service to identify issues
 */

require('dotenv').config();
const mongoose = require('mongoose');
const ESGReporter = require('./services/esgReporter');
const FoodLog = require('./models/FoodLog');
const User = require('./models/User');

async function testESGDashboard() {
    try {
        console.log('🔍 Testing ESG Dashboard Data Generation...\n');

        // Connect to database
        console.log('📡 Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Connected to MongoDB\n');

        // Check for kitchen users
        console.log('👨‍🍳 Checking for kitchen users...');
        const kitchenCount = await User.countDocuments({ role: 'kitchen' });
        console.log(`   Found ${kitchenCount} kitchen users\n`);

        if (kitchenCount === 0) {
            console.log('⚠️  No kitchen users found. ESG dashboard needs kitchen data.');
            console.log('   Run: POST /api/seed/demo-data to create demo data\n');
        }

        // Check for food logs
        console.log('📊 Checking for food logs...');
        const foodLogCount = await FoodLog.countDocuments();
        console.log(`   Found ${foodLogCount} food logs\n`);

        if (foodLogCount === 0) {
            console.log('⚠️  No food logs found. ESG dashboard needs food log data.');
            console.log('   Run: POST /api/seed/demo-data to create demo data\n');
        }

        // Sample a few food logs to check structure
        if (foodLogCount > 0) {
            console.log('🔬 Sampling food log structure...');
            const sampleLog = await FoodLog.findOne().lean();
            console.log('   Sample log fields:', Object.keys(sampleLog));
            console.log('   Has items:', !!sampleLog.items);
            console.log('   Has totalCooked:', !!sampleLog.totalCooked);
            console.log('   Has totalLeftover:', !!sampleLog.totalLeftover);
            console.log('   Has carbonImpact:', !!sampleLog.carbonImpact);
            console.log('');
        }

        // Test ESG Reporter
        console.log('🧪 Testing ESG Reporter service...');
        const esgReporter = new ESGReporter();

        // Test with no filters
        console.log('   Testing getDashboardMetrics() with no filters...');
        const startTime = Date.now();
        const metrics = await esgReporter.getDashboardMetrics({});
        const duration = Date.now() - startTime;
        
        console.log(`   ✅ Completed in ${duration}ms\n`);

        // Display results
        console.log('📈 ESG Dashboard Metrics:');
        console.log('');
        console.log('Environmental:');
        console.log(`   - Total Waste Reduced: ${metrics.environmental.totalWasteReduced} kg`);
        console.log(`   - Carbon Emissions Avoided: ${metrics.environmental.carbonEmissionsAvoided} kg CO2e`);
        console.log(`   - Biogas Energy Generated: ${metrics.environmental.biogasEnergyGenerated} kWh`);
        console.log(`   - Water Saved: ${metrics.environmental.waterSaved} L`);
        console.log(`   - Breakdown items: ${metrics.environmental.breakdown?.length || 0}`);
        console.log('');
        console.log('Social:');
        console.log(`   - Meals Redistributed: ${metrics.social.mealsRedistributed}`);
        console.log(`   - People Served: ${metrics.social.peopleServed}`);
        console.log(`   - NGO Partnerships: ${metrics.social.ngoPartnerships}`);
        console.log(`   - Communities Reached: ${metrics.social.communitiesReached}`);
        console.log(`   - Breakdown items: ${metrics.social.breakdown?.length || 0}`);
        console.log('');
        console.log('Governance:');
        console.log(`   - Compliance Rate: ${metrics.governance.complianceRate}%`);
        console.log(`   - Audit Completion: ${metrics.governance.auditCompletion}%`);
        console.log(`   - Data Quality Score: ${metrics.governance.dataQualityScore}%`);
        console.log(`   - Average Response Time: ${metrics.governance.averageResponseTime}h`);
        console.log(`   - Issues Resolved: ${metrics.governance.issuesResolved}`);
        console.log('');

        // Test with date filters
        console.log('🧪 Testing with date filters...');
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - 30);
        
        const filteredMetrics = await esgReporter.getDashboardMetrics({
            startDate,
            endDate
        });
        
        console.log(`   ✅ Last 30 days: ${filteredMetrics.environmental.totalWasteReduced} kg waste reduced\n`);

        // Check for empty state handling
        console.log('🧪 Testing empty state handling...');
        const futureDate = new Date();
        futureDate.setFullYear(futureDate.getFullYear() + 1);
        
        const emptyMetrics = await esgReporter.getDashboardMetrics({
            startDate: futureDate,
            endDate: futureDate
        });
        
        console.log('   Empty state metrics:');
        console.log(`   - Waste Reduced: ${emptyMetrics.environmental.totalWasteReduced} kg`);
        console.log(`   - Meals Redistributed: ${emptyMetrics.social.mealsRedistributed}`);
        console.log(`   - Compliance Rate: ${emptyMetrics.governance.complianceRate}%`);
        console.log('');

        console.log('✅ All tests completed successfully!');
        console.log('');
        console.log('Summary:');
        console.log(`   - Kitchen users: ${kitchenCount}`);
        console.log(`   - Food logs: ${foodLogCount}`);
        console.log(`   - ESG metrics generation: Working`);
        console.log(`   - Empty state handling: ${emptyMetrics.environmental.totalWasteReduced === 0 ? 'Working' : 'Needs fix'}`);
        console.log(`   - Performance: ${duration}ms (target: <2000ms)`);

    } catch (error) {
        console.error('❌ Error during testing:', error);
        console.error('Stack trace:', error.stack);
    } finally {
        await mongoose.disconnect();
        console.log('\n📡 Disconnected from MongoDB');
    }
}

// Run the test
testESGDashboard();
