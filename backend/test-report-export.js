/**
 * Manual Test Script for Report Export Functionality
 * Tests PDF and CSV generation with checksum verification
 */

require('dotenv').config();
const mongoose = require('mongoose');
const reportExportService = require('./services/reportExportService');
const ESGReport = require('./models/ESGReport');

// Sample report data for testing
const sampleReport = {
    reportId: 'TEST-2024-001',
    period: 'monthly',
    startDate: new Date('2024-01-01'),
    endDate: new Date('2024-01-31'),
    generatedAt: new Date(),
    language: 'en',
    filters: {
        region: 'North America',
        institutionType: 'University'
    },
    metrics: {
        environmental: {
            totalWasteReduced: 1250.75,
            carbonEmissionsAvoided: 3752.25,
            biogasEnergyGenerated: 625.38,
            waterSaved: 15009.00,
            breakdown: [
                { category: 'Food Waste', value: 1000, unit: 'kg' },
                { category: 'Packaging', value: 250.75, unit: 'kg' }
            ]
        },
        social: {
            mealsRedistributed: 4500,
            peopleServed: 1350,
            ngoPartnerships: 12,
            communitiesReached: 8,
            breakdown: [
                { ngoId: '507f1f77bcf86cd799439011', mealsProvided: 2000, region: 'Downtown' },
                { ngoId: '507f1f77bcf86cd799439012', mealsProvided: 2500, region: 'Suburbs' }
            ]
        },
        governance: {
            complianceRate: 92.5,
            auditCompletion: 88.0,
            dataQualityScore: 95.3,
            averageResponseTime: 2.5,
            issuesResolved: 45
        }
    },
    compliance: {
        status: 'compliant',
        threshold: 85,
        gaps: [
            {
                category: 'Environmental',
                description: 'Biogas energy generation below target',
                severity: 'low'
            }
        ],
        trends: [
            { period: '2024-01', complianceRate: 92.5, timestamp: new Date('2024-01-31') },
            { period: '2023-12', complianceRate: 90.0, timestamp: new Date('2023-12-31') }
        ]
    },
    aiInsights: {
        recommendations: [
            'Increase meal planning accuracy to reduce waste by 15%',
            'Partner with 3 additional NGOs in underserved areas',
            'Implement real-time tracking for all food transfers',
            'Conduct quarterly compliance audits',
            'Enhance data collection processes for better quality scores'
        ],
        predictions: [
            { metric: 'Waste Reduction', predictedValue: 1400, confidence: 0.85, timeframe: 'Next Month' },
            { metric: 'Meals Redistributed', predictedValue: 5000, confidence: 0.78, timeframe: 'Next Month' }
        ],
        generatedAt: new Date()
    },
    checksum: '',
    status: 'completed'
};

async function testReportExport() {
    console.log('🧪 Testing Report Export Functionality\n');

    try {
        // Test 1: Calculate Checksum
        console.log('Test 1: Calculate Checksum');
        const checksum = reportExportService.calculateChecksum(sampleReport);
        sampleReport.checksum = checksum;
        console.log(`✅ Checksum calculated: ${checksum.substring(0, 16)}...\n`);

        // Test 2: Verify Checksum
        console.log('Test 2: Verify Checksum');
        const verifyChecksum = reportExportService.calculateChecksum(sampleReport);
        if (checksum === verifyChecksum) {
            console.log('✅ Checksum verification passed\n');
        } else {
            console.log('❌ Checksum verification failed\n');
        }

        // Test 3: Generate Secure Download URL
        console.log('Test 3: Generate Secure Download URL');
        const { downloadUrl, expiresAt, token } = reportExportService.generateSecureDownloadUrl(
            sampleReport.reportId,
            'pdf',
            24
        );
        console.log(`✅ Download URL: ${downloadUrl}`);
        console.log(`✅ Expires at: ${expiresAt.toISOString()}`);
        console.log(`✅ Token: ${token.substring(0, 16)}...\n`);

        // Test 4: Generate CSV Export
        console.log('Test 4: Generate CSV Export');
        const csvData = reportExportService.generateCSV(sampleReport);
        console.log(`✅ CSV generated (${csvData.length} characters)`);
        console.log('First 200 characters:');
        console.log(csvData.substring(0, 200) + '...\n');

        // Save CSV to file
        const csvFilename = `test-report-${Date.now()}.csv`;
        await reportExportService.saveFile(csvFilename, csvData);
        console.log(`✅ CSV saved to: backend/exports/${csvFilename}\n`);

        // Test 5: Generate PDF Export
        console.log('Test 5: Generate PDF Export');
        const pdfBuffer = await reportExportService.generatePDF(sampleReport);
        console.log(`✅ PDF generated (${pdfBuffer.length} bytes)`);

        // Save PDF to file
        const pdfFilename = `test-report-${Date.now()}.pdf`;
        await reportExportService.saveFile(pdfFilename, pdfBuffer);
        console.log(`✅ PDF saved to: backend/exports/${pdfFilename}\n`);

        // Test 6: Test with Database (if connected)
        if (process.env.MONGODB_URI) {
            console.log('Test 6: Database Integration Test');
            await mongoose.connect(process.env.MONGODB_URI);
            console.log('✅ Connected to MongoDB');

            // Create test report in database
            const testReport = new ESGReport({
                ...sampleReport,
                generatedBy: new mongoose.Types.ObjectId()
            });
            await testReport.save();
            console.log(`✅ Test report saved to database: ${testReport.reportId}`);

            // Retrieve and verify
            const retrieved = await ESGReport.findOne({ reportId: testReport.reportId }).lean();
            const retrievedChecksum = reportExportService.calculateChecksum(retrieved);
            
            if (retrievedChecksum === retrieved.checksum) {
                console.log('✅ Database round-trip checksum verification passed');
            } else {
                console.log('❌ Database round-trip checksum verification failed');
            }

            // Clean up
            await ESGReport.deleteOne({ reportId: testReport.reportId });
            console.log('✅ Test report cleaned up from database\n');

            await mongoose.disconnect();
        } else {
            console.log('Test 6: Skipped (MONGODB_URI not configured)\n');
        }

        // Test 7: Cleanup Old Files
        console.log('Test 7: Cleanup Old Files');
        await reportExportService.cleanupOldFiles();
        console.log('✅ Old files cleanup completed\n');

        console.log('🎉 All tests completed successfully!');
        console.log('\nGenerated files can be found in: backend/exports/');
        console.log('You can open the PDF and CSV files to verify the formatting.\n');

    } catch (error) {
        console.error('❌ Test failed:', error);
        console.error(error.stack);
        process.exit(1);
    }
}

// Run tests
testReportExport()
    .then(() => process.exit(0))
    .catch(error => {
        console.error('Fatal error:', error);
        process.exit(1);
    });
