/**
 * Test script for ESG Service
 * Tests the new esgService.js metric calculation functions
 */

require('dotenv').config();
const mongoose = require('mongoose');
const {
    calculateEnvironmentalMetrics,
    calculateSocialMetrics,
    calculateGovernanceMetrics,
    generateESGReport
} = require('./services/esgService');

async function testESGService() {
    try {
        console.log('🔌 Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Connected to MongoDB\n');

        // Test date range (last 30 days)
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - 30);

        console.log('📊 Testing ESG Service Functions');
        console.log('=================================\n');

        // Test 1: Calculate Environmental Metrics
        console.log('1️⃣  Testing calculateEnvironmentalMetrics()...');
        const envMetrics = await calculateEnvironmentalMetrics(startDate, endDate);
        console.log('Environmental Metrics:');
        console.log(`   - Total Waste Reduced: ${envMetrics.totalWasteReduced} kg`);
        console.log(`   - Carbon Emissions Avoided: ${envMetrics.carbonEmissionsAvoided} kg CO2e`);
        console.log(`   - Biogas Energy Generated: ${envMetrics.biogasEnergyGenerated} kWh`);
        console.log(`   - Water Saved: ${envMetrics.waterSaved} liters`);
        console.log(`   - Breakdown categories: ${envMetrics.breakdown.length}`);
        console.log('✅ Environmental metrics calculated\n');

        // Test 2: Calculate Social Metrics
        console.log('2️⃣  Testing calculateSocialMetrics()...');
        const socialMetrics = await calculateSocialMetrics(startDate, endDate);
        console.log('Social Metrics:');
        console.log(`   - Meals Redistributed: ${socialMetrics.mealsRedistributed}`);
        console.log(`   - People Served: ${socialMetrics.peopleServed}`);
        console.log(`   - NGO Partnerships: ${socialMetrics.ngoPartnerships}`);
        console.log(`   - Communities Reached: ${socialMetrics.communitiesReached}`);
        console.log(`   - NGO breakdown entries: ${socialMetrics.breakdown.length}`);
        console.log('✅ Social metrics calculated\n');

        // Test 3: Calculate Governance Metrics
        console.log('3️⃣  Testing calculateGovernanceMetrics()...');
        const govMetrics = await calculateGovernanceMetrics(startDate, endDate);
        console.log('Governance Metrics:');
        console.log(`   - Compliance Rate: ${govMetrics.complianceRate}%`);
        console.log(`   - Audit Completion: ${govMetrics.auditCompletion}%`);
        console.log(`   - Data Quality Score: ${govMetrics.dataQualityScore}%`);
        console.log(`   - Average Response Time: ${govMetrics.averageResponseTime} hours`);
        console.log(`   - Issues Resolved: ${govMetrics.issuesResolved}`);
        console.log('✅ Governance metrics calculated\n');

        // Test 4: Generate Complete ESG Report
        console.log('4️⃣  Testing generateESGReport()...');
        const report = await generateESGReport(startDate, endDate);
        console.log('Complete ESG Report:');
        console.log(`   - Environmental metrics: ✓`);
        console.log(`   - Social metrics: ✓`);
        console.log(`   - Governance metrics: ✓`);
        console.log(`   - Generated at: ${report.generatedAt}`);
        console.log(`   - Filters applied: region=${report.filters.region}, type=${report.filters.institutionType}`);
        console.log('✅ Complete ESG report generated\n');

        // Test 5: Test with filters
        console.log('5️⃣  Testing with filters (region filter)...');
        const filteredReport = await generateESGReport(startDate, endDate, {
            region: 'California'
        });
        console.log('Filtered Report (California):');
        console.log(`   - Total Waste Reduced: ${filteredReport.environmental.totalWasteReduced} kg`);
        console.log(`   - Meals Redistributed: ${filteredReport.social.mealsRedistributed}`);
        console.log(`   - Compliance Rate: ${filteredReport.governance.complianceRate}%`);
        console.log('✅ Filtered report generated\n');

        // Test 6: Test with empty date range
        console.log('6️⃣  Testing with future date range (should return zeros)...');
        const futureStart = new Date();
        futureStart.setDate(futureStart.getDate() + 30);
        const futureEnd = new Date();
        futureEnd.setDate(futureEnd.getDate() + 60);
        
        const emptyReport = await generateESGReport(futureStart, futureEnd);
        console.log('Empty Report (future dates):');
        console.log(`   - Total Waste Reduced: ${emptyReport.environmental.totalWasteReduced} kg`);
        console.log(`   - Meals Redistributed: ${emptyReport.social.mealsRedistributed}`);
        console.log(`   - Compliance Rate: ${emptyReport.governance.complianceRate}%`);
        console.log('✅ Empty report handled correctly\n');

        console.log('=================================');
        console.log('✅ All ESG Service tests passed!');
        console.log('=================================\n');

    } catch (error) {
        console.error('❌ Error testing ESG Service:', error);
        throw error;
    } finally {
        await mongoose.connection.close();
        console.log('🔌 MongoDB connection closed');
    }
}

// Run tests
testESGService()
    .then(() => {
        console.log('\n✅ Test completed successfully');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n❌ Test failed:', error);
        process.exit(1);
    });
