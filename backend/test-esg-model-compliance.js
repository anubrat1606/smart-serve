/**
 * Test script to verify ESGReport model with compliance features
 * Run with: node backend/test-esg-model-compliance.js
 */

const mongoose = require('mongoose');
require('dotenv').config();

// Import the ESGReport model
const ESGReport = require('./models/ESGReport');

async function testESGReportModel() {
    try {
        console.log('🔌 Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Connected to MongoDB\n');

        // Create a test ESG report with compliance and AI insights
        const testReport = {
            reportId: `TEST-${Date.now()}`,
            period: 'monthly',
            startDate: new Date('2024-01-01'),
            endDate: new Date('2024-01-31'),
            generatedBy: new mongoose.Types.ObjectId(),
            language: 'en',
            filters: {
                region: 'North America',
                institutionType: 'University',
            },
            metrics: {
                environmental: {
                    totalWasteReduced: 1500,
                    carbonEmissionsAvoided: 3000,
                    biogasEnergyGenerated: 500,
                    waterSaved: 10000,
                    breakdown: [
                        { category: 'Food Waste', value: 1500, unit: 'kg' }
                    ],
                },
                social: {
                    mealsRedistributed: 5000,
                    peopleServed: 2500,
                    ngoPartnerships: 10,
                    communitiesReached: 5,
                    breakdown: [],
                },
                governance: {
                    complianceRate: 82,
                    auditCompletion: 90,
                    dataQualityScore: 95,
                    averageResponseTime: 2.5,
                    issuesResolved: 15,
                },
            },
            compliance: {
                status: 'warning',
                threshold: 85,
                gaps: [
                    {
                        category: 'Compliance Rate',
                        description: 'Compliance rate is below threshold (82% < 85%)',
                        severity: 'medium',
                    },
                ],
                trends: [
                    {
                        period: '2023-12',
                        complianceRate: 88,
                        timestamp: new Date('2023-12-31'),
                    },
                    {
                        period: '2024-01',
                        complianceRate: 82,
                        timestamp: new Date('2024-01-31'),
                    },
                ],
            },
            aiInsights: {
                recommendations: [
                    'Increase audit frequency to improve compliance rate',
                    'Focus on data quality improvements in underperforming regions',
                    'Implement automated compliance monitoring system',
                ],
                predictions: [
                    {
                        metric: 'Compliance Rate',
                        predictedValue: 87,
                        confidence: 0.85,
                        timeframe: 'Next Quarter',
                    },
                    {
                        metric: 'Waste Reduction',
                        predictedValue: 1800,
                        confidence: 0.78,
                        timeframe: 'Next Month',
                    },
                ],
                generatedAt: new Date(),
            },
            checksum: 'test-checksum-12345',
            status: 'completed',
        };

        console.log('📝 Creating test ESG report with compliance features...');
        const report = new ESGReport(testReport);
        await report.save();
        console.log('✅ Report created successfully\n');

        console.log('📊 Report Details:');
        console.log(`   Report ID: ${report.reportId}`);
        console.log(`   Period: ${report.period}`);
        console.log(`   Compliance Status: ${report.compliance.status}`);
        console.log(`   Compliance Threshold: ${report.compliance.threshold}%`);
        console.log(`   Compliance Gaps: ${report.compliance.gaps.length}`);
        console.log(`   Compliance Trends: ${report.compliance.trends.length}`);
        console.log(`   AI Recommendations: ${report.aiInsights.recommendations.length}`);
        console.log(`   AI Predictions: ${report.aiInsights.predictions.length}\n`);

        // Test querying by compliance status
        console.log('🔍 Testing compliance status index...');
        const warningReports = await ESGReport.find({ 'compliance.status': 'warning' });
        console.log(`✅ Found ${warningReports.length} report(s) with warning status\n`);

        // Test querying by generatedAt
        console.log('🔍 Testing generatedAt index...');
        const recentReports = await ESGReport.find().sort({ generatedAt: -1 }).limit(1);
        console.log(`✅ Found most recent report: ${recentReports[0].reportId}\n`);

        // Clean up test data
        console.log('🧹 Cleaning up test data...');
        await ESGReport.deleteOne({ reportId: report.reportId });
        console.log('✅ Test data cleaned up\n');

        console.log('✅ All tests passed! ESGReport model with compliance features is working correctly.');

    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error(error);
    } finally {
        await mongoose.connection.close();
        console.log('\n🔌 Disconnected from MongoDB');
    }
}

// Run the test
testESGReportModel();
