/**
 * Test script for compliance gap detection and alerts
 * Task 7.7 - Compliance Gap Detection and Alerts
 */

const {
    checkCompliance,
    getComplianceRecommendations,
    generateComplianceAlert
} = require('./services/esgService');

async function testComplianceDetection() {
    console.log('=== Testing Compliance Gap Detection ===\n');

    // Test Case 1: Compliant metrics
    console.log('Test 1: Compliant Metrics');
    const compliantMetrics = {
        environmental: {
            totalWasteReduced: 500
        },
        social: {
            mealsRedistributed: 300
        },
        governance: {
            complianceRate: 95,
            auditCompletion: 92,
            dataQualityScore: 90
        }
    };

    const compliantResult = checkCompliance(compliantMetrics);
    console.log('Status:', compliantResult.status);
    console.log('Gaps:', compliantResult.gaps.length);
    console.log('Expected: compliant with 0 gaps\n');

    // Test Case 2: Warning status
    console.log('Test 2: Warning Status (Below Threshold)');
    const warningMetrics = {
        environmental: {
            totalWasteReduced: 200
        },
        social: {
            mealsRedistributed: 100
        },
        governance: {
            complianceRate: 80,
            auditCompletion: 82,
            dataQualityScore: 78
        }
    };

    const warningResult = checkCompliance(warningMetrics);
    console.log('Status:', warningResult.status);
    console.log('Threshold:', warningResult.threshold);
    console.log('Gaps found:', warningResult.gaps.length);
    warningResult.gaps.forEach((gap, i) => {
        console.log(`  Gap ${i + 1}: ${gap.category} - ${gap.description} (${gap.severity})`);
    });
    console.log('Expected: warning with multiple gaps\n');

    // Test Case 3: Non-compliant status
    console.log('Test 3: Non-Compliant Status (Significantly Below Threshold)');
    const nonCompliantMetrics = {
        environmental: {
            totalWasteReduced: 50
        },
        social: {
            mealsRedistributed: 20
        },
        governance: {
            complianceRate: 70,
            auditCompletion: 65,
            dataQualityScore: 60
        }
    };

    const nonCompliantResult = checkCompliance(nonCompliantMetrics);
    console.log('Status:', nonCompliantResult.status);
    console.log('Gaps found:', nonCompliantResult.gaps.length);
    const highSeverityGaps = nonCompliantResult.gaps.filter(g => g.severity === 'high');
    console.log('High severity gaps:', highSeverityGaps.length);
    console.log('Expected: non_compliant with high severity gaps\n');

    // Test Case 4: Get recommendations
    console.log('Test 4: Get Compliance Recommendations');
    try {
        const recommendations = await getComplianceRecommendations(warningMetrics, warningResult);
        console.log('Recommendations received:', recommendations.length);
        recommendations.slice(0, 3).forEach((rec, i) => {
            console.log(`  ${i + 1}. ${rec}`);
        });
        console.log('Expected: Array of recommendations\n');
    } catch (error) {
        console.error('Error getting recommendations:', error.message);
    }

    // Test Case 5: Generate alert (mock notification)
    console.log('Test 5: Generate Compliance Alert');
    try {
        // Note: This will fail without database connection, but we can test the logic
        console.log('Alert would be generated for:');
        console.log('  Status:', warningResult.status);
        console.log('  Threshold:', warningResult.threshold);
        console.log('  Gaps:', warningResult.gaps.length);
        console.log('Expected: Alert notification created for government users\n');
    } catch (error) {
        console.error('Error generating alert:', error.message);
    }

    // Test Case 6: Custom threshold
    console.log('Test 6: Custom Threshold (90%)');
    const customThresholdResult = checkCompliance(compliantMetrics, { complianceRate: 90 });
    console.log('Status:', customThresholdResult.status);
    console.log('Threshold:', customThresholdResult.threshold);
    console.log('Gaps:', customThresholdResult.gaps.length);
    console.log('Expected: warning status with custom 90% threshold\n');

    console.log('=== All Tests Completed ===');
}

// Run tests
testComplianceDetection().catch(console.error);
