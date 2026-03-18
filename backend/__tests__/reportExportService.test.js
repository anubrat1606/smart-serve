/**
 * Unit Tests for Report Export Service
 * Tests PDF generation, CSV generation, checksum calculation, and secure URL generation
 */

const reportExportService = require('../services/reportExportService');

describe('Report Export Service', () => {
    // Sample report data for testing
    const sampleReport = {
        reportId: 'TEST-2024-001',
        period: 'monthly',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
        generatedAt: new Date('2024-01-31T23:59:59Z'),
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
                    { category: 'Food Waste', value: 1000, unit: 'kg' }
                ]
            },
            social: {
                mealsRedistributed: 4500,
                peopleServed: 1350,
                ngoPartnerships: 12,
                communitiesReached: 8,
                breakdown: []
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
            gaps: [],
            trends: []
        },
        aiInsights: {
            recommendations: ['Recommendation 1', 'Recommendation 2'],
            predictions: [],
            generatedAt: new Date('2024-01-31T23:59:59Z')
        },
        checksum: ''
    };

    describe('calculateChecksum', () => {
        it('should generate a valid SHA-256 checksum', () => {
            const checksum = reportExportService.calculateChecksum(sampleReport);
            
            expect(checksum).toBeDefined();
            expect(typeof checksum).toBe('string');
            expect(checksum.length).toBe(64); // SHA-256 produces 64 hex characters
            expect(checksum).toMatch(/^[a-f0-9]{64}$/); // Only hex characters
        });

        it('should generate consistent checksums for same data', () => {
            const checksum1 = reportExportService.calculateChecksum(sampleReport);
            const checksum2 = reportExportService.calculateChecksum(sampleReport);
            
            expect(checksum1).toBe(checksum2);
        });

        it('should generate different checksums for different data', () => {
            const checksum1 = reportExportService.calculateChecksum(sampleReport);
            
            const modifiedReport = {
                ...sampleReport,
                metrics: {
                    ...sampleReport.metrics,
                    environmental: {
                        ...sampleReport.metrics.environmental,
                        totalWasteReduced: 9999
                    }
                }
            };
            
            const checksum2 = reportExportService.calculateChecksum(modifiedReport);
            
            expect(checksum1).not.toBe(checksum2);
        });

        it('should only include essential fields in checksum calculation', () => {
            const report1 = { ...sampleReport, checksum: 'old-checksum' };
            const report2 = { ...sampleReport, checksum: 'different-checksum' };
            
            const checksum1 = reportExportService.calculateChecksum(report1);
            const checksum2 = reportExportService.calculateChecksum(report2);
            
            // Checksums should be same since checksum field is not included in calculation
            expect(checksum1).toBe(checksum2);
        });
    });

    describe('generateSecureDownloadUrl', () => {
        it('should generate a download URL with token', () => {
            const { downloadUrl, expiresAt, token } = reportExportService.generateSecureDownloadUrl(
                'TEST-001',
                'pdf',
                24
            );
            
            expect(downloadUrl).toBeDefined();
            expect(downloadUrl).toContain('/api/esg/download/TEST-001/pdf');
            expect(downloadUrl).toContain('token=');
            expect(token).toBeDefined();
            expect(token.length).toBe(64); // 32 bytes = 64 hex characters
        });

        it('should set expiration time correctly', () => {
            const hours = 24;
            const before = Date.now();
            
            const { expiresAt } = reportExportService.generateSecureDownloadUrl(
                'TEST-001',
                'pdf',
                hours
            );
            
            const after = Date.now();
            const expectedExpiration = before + (hours * 60 * 60 * 1000);
            
            expect(expiresAt.getTime()).toBeGreaterThanOrEqual(expectedExpiration);
            expect(expiresAt.getTime()).toBeLessThanOrEqual(after + (hours * 60 * 60 * 1000));
        });

        it('should generate unique tokens for each call', () => {
            const result1 = reportExportService.generateSecureDownloadUrl('TEST-001', 'pdf', 24);
            const result2 = reportExportService.generateSecureDownloadUrl('TEST-001', 'pdf', 24);
            
            expect(result1.token).not.toBe(result2.token);
        });
    });

    describe('generateCSV', () => {
        beforeEach(() => {
            sampleReport.checksum = reportExportService.calculateChecksum(sampleReport);
        });

        it('should generate valid CSV data', () => {
            const csv = reportExportService.generateCSV(sampleReport);
            
            expect(csv).toBeDefined();
            expect(typeof csv).toBe('string');
            expect(csv.length).toBeGreaterThan(0);
        });

        it('should include report header information', () => {
            const csv = reportExportService.generateCSV(sampleReport);
            
            expect(csv).toContain('ESG Compliance Report');
            expect(csv).toContain('Report ID,TEST-2024-001');
            expect(csv).toContain('Period,monthly');
            expect(csv).toContain(`Checksum,${sampleReport.checksum}`);
        });

        it('should include all metric categories', () => {
            const csv = reportExportService.generateCSV(sampleReport);
            
            expect(csv).toContain('Environmental Impact Metrics');
            expect(csv).toContain('Social Impact Metrics');
            expect(csv).toContain('Governance Metrics');
        });

        it('should include environmental metrics with correct values', () => {
            const csv = reportExportService.generateCSV(sampleReport);
            
            expect(csv).toContain('Total Waste Reduced,1250.75,kg');
            expect(csv).toContain('Carbon Emissions Avoided,3752.25,kg CO2e');
            expect(csv).toContain('Biogas Energy Generated,625.38,kWh');
            expect(csv).toContain('Water Saved,15009,liters');
        });

        it('should include social metrics with correct values', () => {
            const csv = reportExportService.generateCSV(sampleReport);
            
            expect(csv).toContain('Meals Redistributed,4500');
            expect(csv).toContain('People Served,1350');
            expect(csv).toContain('NGO Partnerships,12');
            expect(csv).toContain('Communities Reached,8');
        });

        it('should include governance metrics with correct values', () => {
            const csv = reportExportService.generateCSV(sampleReport);
            
            expect(csv).toContain('Compliance Rate,92.5,%');
            expect(csv).toContain('Audit Completion,88,%');
            expect(csv).toContain('Data Quality Score,95.3,/100');
            expect(csv).toContain('Average Response Time,2.5,hours');
            expect(csv).toContain('Issues Resolved,45,count');
        });

        it('should include compliance status when present', () => {
            const csv = reportExportService.generateCSV(sampleReport);
            
            expect(csv).toContain('Compliance Status');
            expect(csv).toContain('Status,compliant');
            expect(csv).toContain('Threshold,85%');
        });

        it('should include AI insights when present', () => {
            const csv = reportExportService.generateCSV(sampleReport);
            
            expect(csv).toContain('AI-Powered Recommendations');
            expect(csv).toContain('Recommendation 1');
            expect(csv).toContain('Recommendation 2');
        });

        it('should include filters when present', () => {
            const csv = reportExportService.generateCSV(sampleReport);
            
            expect(csv).toContain('Filters Applied');
            expect(csv).toContain('Region,North America');
            expect(csv).toContain('Institution Type,University');
        });

        it('should handle reports without filters', () => {
            const reportWithoutFilters = {
                ...sampleReport,
                filters: {}
            };
            
            const csv = reportExportService.generateCSV(reportWithoutFilters);
            
            expect(csv).toBeDefined();
            expect(csv).toContain('ESG Compliance Report');
        });

        it('should escape commas in text fields', () => {
            const reportWithCommas = {
                ...sampleReport,
                aiInsights: {
                    recommendations: ['Test, with, commas'],
                    predictions: [],
                    generatedAt: new Date()
                }
            };
            
            const csv = reportExportService.generateCSV(reportWithCommas);
            
            // Should be wrapped in quotes when containing commas
            expect(csv).toContain('"Test, with, commas"');
        });
    });

    describe('generatePDF', () => {
        beforeEach(() => {
            sampleReport.checksum = reportExportService.calculateChecksum(sampleReport);
        });

        it('should generate a valid PDF buffer', async () => {
            const pdfBuffer = await reportExportService.generatePDF(sampleReport);
            
            expect(pdfBuffer).toBeDefined();
            expect(Buffer.isBuffer(pdfBuffer)).toBe(true);
            expect(pdfBuffer.length).toBeGreaterThan(0);
        });

        it('should generate PDF with correct header', async () => {
            const pdfBuffer = await reportExportService.generatePDF(sampleReport);
            const pdfString = pdfBuffer.toString('utf-8');
            
            // PDF files start with %PDF
            expect(pdfBuffer.toString('utf-8', 0, 4)).toBe('%PDF');
        });

        it('should include report ID in PDF', async () => {
            const pdfBuffer = await reportExportService.generatePDF(sampleReport);
            const pdfString = pdfBuffer.toString('utf-8');
            
            expect(pdfString).toContain('TEST-2024-001');
        });

        it('should include checksum in PDF', async () => {
            const pdfBuffer = await reportExportService.generatePDF(sampleReport);
            const pdfString = pdfBuffer.toString('utf-8');
            
            expect(pdfString).toContain(sampleReport.checksum);
        });

        it('should handle reports with minimal data', async () => {
            const minimalReport = {
                reportId: 'MIN-001',
                period: 'monthly',
                startDate: new Date('2024-01-01'),
                endDate: new Date('2024-01-31'),
                generatedAt: new Date(),
                language: 'en',
                filters: {},
                metrics: {
                    environmental: {
                        totalWasteReduced: 0,
                        carbonEmissionsAvoided: 0,
                        biogasEnergyGenerated: 0,
                        waterSaved: 0,
                        breakdown: []
                    },
                    social: {
                        mealsRedistributed: 0,
                        peopleServed: 0,
                        ngoPartnerships: 0,
                        communitiesReached: 0,
                        breakdown: []
                    },
                    governance: {
                        complianceRate: 0,
                        auditCompletion: 0,
                        dataQualityScore: 0,
                        averageResponseTime: 0,
                        issuesResolved: 0
                    }
                },
                checksum: 'test-checksum'
            };
            
            const pdfBuffer = await reportExportService.generatePDF(minimalReport);
            
            expect(pdfBuffer).toBeDefined();
            expect(Buffer.isBuffer(pdfBuffer)).toBe(true);
            expect(pdfBuffer.length).toBeGreaterThan(0);
        });

        it('should handle reports without AI insights', async () => {
            const reportWithoutAI = {
                ...sampleReport,
                aiInsights: undefined
            };
            
            const pdfBuffer = await reportExportService.generatePDF(reportWithoutAI);
            
            expect(pdfBuffer).toBeDefined();
            expect(Buffer.isBuffer(pdfBuffer)).toBe(true);
        });

        it('should handle reports without compliance data', async () => {
            const reportWithoutCompliance = {
                ...sampleReport,
                compliance: undefined
            };
            
            const pdfBuffer = await reportExportService.generatePDF(reportWithoutCompliance);
            
            expect(pdfBuffer).toBeDefined();
            expect(Buffer.isBuffer(pdfBuffer)).toBe(true);
        });
    });

    describe('Edge Cases', () => {
        it('should handle very large metric values', () => {
            const largeReport = {
                ...sampleReport,
                metrics: {
                    ...sampleReport.metrics,
                    environmental: {
                        ...sampleReport.metrics.environmental,
                        totalWasteReduced: 999999999.99
                    }
                }
            };
            
            const csv = reportExportService.generateCSV(largeReport);
            expect(csv).toContain('999999999.99');
        });

        it('should handle zero values correctly', () => {
            const zeroReport = {
                ...sampleReport,
                metrics: {
                    environmental: {
                        totalWasteReduced: 0,
                        carbonEmissionsAvoided: 0,
                        biogasEnergyGenerated: 0,
                        waterSaved: 0,
                        breakdown: []
                    },
                    social: {
                        mealsRedistributed: 0,
                        peopleServed: 0,
                        ngoPartnerships: 0,
                        communitiesReached: 0,
                        breakdown: []
                    },
                    governance: {
                        complianceRate: 0,
                        auditCompletion: 0,
                        dataQualityScore: 0,
                        averageResponseTime: 0,
                        issuesResolved: 0
                    }
                }
            };
            
            const csv = reportExportService.generateCSV(zeroReport);
            expect(csv).toContain('Total Waste Reduced,0,kg');
        });

        it('should handle special characters in text fields', () => {
            const specialReport = {
                ...sampleReport,
                filters: {
                    region: 'North & South America',
                    institutionType: 'University "Elite"'
                }
            };
            
            const csv = reportExportService.generateCSV(specialReport);
            expect(csv).toBeDefined();
        });
    });
});
