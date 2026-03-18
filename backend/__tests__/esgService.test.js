/**
 * Unit tests for ESG Service
 * Tests metric calculation functions
 */

const {
    calculateEnvironmentalMetrics,
    calculateSocialMetrics,
    calculateGovernanceMetrics,
    generateESGReport,
    checkCompliance,
    getComplianceTrends,
    getComplianceRecommendations,
    generateComplianceAlert
} = require('../services/esgService');

// Mock the models
jest.mock('../models/FoodLog');
jest.mock('../models/Pickup');
jest.mock('../models/User');
jest.mock('../models/AuditLog');
jest.mock('../models/Notification');
jest.mock('../services/geminiService');

const FoodLog = require('../models/FoodLog');
const Pickup = require('../models/Pickup');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

describe('ESG Service', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('calculateEnvironmentalMetrics', () => {
        it('should calculate environmental metrics with correct formulas', async () => {
            // Mock kitchen users
            User.find.mockReturnValue({
                select: jest.fn().mockReturnValue({
                    lean: jest.fn().mockResolvedValue([
                        { _id: 'kitchen1' },
                        { _id: 'kitchen2' }
                    ])
                })
            });

            // Mock food logs
            FoodLog.find.mockReturnValue({
                lean: jest.fn().mockResolvedValue([
                    {
                        _id: 'log1',
                        kitchenId: 'kitchen1',
                        totalLeftover: 10, // 10 kg waste
                        emissionFactor: 2.5,
                        items: [
                            { name: 'Rice', quantityLeftover: 5 },
                            { name: 'Vegetables', quantityLeftover: 5 }
                        ]
                    },
                    {
                        _id: 'log2',
                        kitchenId: 'kitchen2',
                        totalLeftover: 20, // 20 kg waste
                        emissionFactor: 3.0,
                        items: [
                            { name: 'Bread', quantityLeftover: 20 }
                        ]
                    }
                ])
            });

            const startDate = new Date('2024-01-01');
            const endDate = new Date('2024-01-31');

            const result = await calculateEnvironmentalMetrics(startDate, endDate);

            // Verify formulas:
            // Total waste = 10 + 20 = 30 kg
            expect(result.totalWasteReduced).toBe(30);

            // Carbon emissions = (10 * 2.5) + (20 * 3.0) = 25 + 60 = 85 kg CO2e
            expect(result.carbonEmissionsAvoided).toBe(85);

            // Biogas energy = 30 * 0.5 = 15 kWh
            expect(result.biogasEnergyGenerated).toBe(15);

            // Water saved = 30 * 1500 = 45000 liters
            expect(result.waterSaved).toBe(45000);

            // Should have breakdown by category
            expect(result.breakdown).toBeDefined();
            expect(result.breakdown.length).toBeGreaterThan(0);
        });

        it('should return zeros when no food logs exist', async () => {
            User.find.mockReturnValue({
                select: jest.fn().mockReturnValue({
                    lean: jest.fn().mockResolvedValue([{ _id: 'kitchen1' }])
                })
            });

            FoodLog.find.mockReturnValue({
                lean: jest.fn().mockResolvedValue([])
            });

            const result = await calculateEnvironmentalMetrics(new Date(), new Date());

            expect(result.totalWasteReduced).toBe(0);
            expect(result.carbonEmissionsAvoided).toBe(0);
            expect(result.biogasEnergyGenerated).toBe(0);
            expect(result.waterSaved).toBe(0);
            expect(result.breakdown).toEqual([]);
        });

        it('should apply filters correctly', async () => {
            User.find.mockReturnValue({
                select: jest.fn().mockReturnValue({
                    lean: jest.fn().mockResolvedValue([{ _id: 'kitchen1' }])
                })
            });

            FoodLog.find.mockReturnValue({
                lean: jest.fn().mockResolvedValue([])
            });

            await calculateEnvironmentalMetrics(new Date(), new Date(), {
                region: 'California',
                institutionType: 'University'
            });

            // Verify User.find was called with filters
            expect(User.find).toHaveBeenCalledWith(
                expect.objectContaining({
                    role: 'kitchen',
                    'address.state': 'California',
                    organization: expect.any(RegExp)
                })
            );
        });
    });

    describe('calculateSocialMetrics', () => {
        it('should calculate social metrics correctly', async () => {
            User.find.mockReturnValue({
                select: jest.fn().mockReturnValue({
                    lean: jest.fn().mockResolvedValue([{ _id: 'kitchen1' }])
                })
            });

            // Mock pickups with populated data
            Pickup.find.mockReturnValue({
                populate: jest.fn().mockReturnThis(),
                lean: jest.fn().mockResolvedValue([
                    {
                        _id: 'pickup1',
                        kitchenId: 'kitchen1',
                        ngoId: {
                            _id: 'ngo1',
                            organization: 'Food Bank A',
                            address: { city: 'San Francisco', state: 'CA' }
                        },
                        surplusId: {
                            foodItems: [
                                { quantity: 8 } // 8 kg = 20 meals (8 / 0.4)
                            ]
                        }
                    },
                    {
                        _id: 'pickup2',
                        kitchenId: 'kitchen1',
                        ngoId: {
                            _id: 'ngo2',
                            organization: 'Food Bank B',
                            address: { city: 'Oakland', state: 'CA' }
                        },
                        surplusId: {
                            foodItems: [
                                { quantity: 4 } // 4 kg = 10 meals (4 / 0.4)
                            ]
                        }
                    }
                ])
            });

            const result = await calculateSocialMetrics(new Date(), new Date());

            // Total meals = 20 + 10 = 30
            expect(result.mealsRedistributed).toBe(30);
            
            // People served = meals (1 meal per person)
            expect(result.peopleServed).toBe(30);
            
            // NGO partnerships = 2 unique NGOs
            expect(result.ngoPartnerships).toBe(2);
            
            // Communities reached = 2 unique cities
            expect(result.communitiesReached).toBe(2);
            
            // Should have breakdown by NGO
            expect(result.breakdown).toHaveLength(2);
        });

        it('should return zeros when no pickups exist', async () => {
            User.find.mockReturnValue({
                select: jest.fn().mockReturnValue({
                    lean: jest.fn().mockResolvedValue([{ _id: 'kitchen1' }])
                })
            });

            Pickup.find.mockReturnValue({
                populate: jest.fn().mockReturnThis(),
                lean: jest.fn().mockResolvedValue([])
            });

            const result = await calculateSocialMetrics(new Date(), new Date());

            expect(result.mealsRedistributed).toBe(0);
            expect(result.peopleServed).toBe(0);
            expect(result.ngoPartnerships).toBe(0);
            expect(result.communitiesReached).toBe(0);
        });
    });

    describe('calculateGovernanceMetrics', () => {
        it('should calculate governance metrics correctly', async () => {
            User.find.mockReturnValue({
                select: jest.fn().mockReturnValue({
                    lean: jest.fn().mockResolvedValue([{ _id: 'kitchen1' }])
                })
            });

            // Mock food logs with varying compliance
            const now = new Date();
            FoodLog.find.mockReturnValue({
                lean: jest.fn().mockResolvedValue([
                    {
                        _id: 'log1',
                        items: [{ name: 'Rice', quantityCooked: 10 }],
                        mealType: 'lunch',
                        date: now,
                        totalCooked: 10,
                        totalLeftover: 2,
                        wastePercentage: 20,
                        createdAt: now
                    },
                    {
                        _id: 'log2',
                        items: [{ name: 'Bread', quantityCooked: 5 }],
                        mealType: 'breakfast',
                        date: now,
                        totalCooked: 5,
                        totalLeftover: 1,
                        wastePercentage: 20,
                        createdAt: now
                    },
                    {
                        _id: 'log3',
                        items: [], // Non-compliant: no items
                        mealType: 'dinner',
                        date: now,
                        totalCooked: 0, // Non-compliant: no food cooked
                        createdAt: now
                    }
                ])
            });

            AuditLog.find.mockReturnValue({
                lean: jest.fn().mockResolvedValue([
                    {
                        entityId: 'log1',
                        action: 'create',
                        timestamp: new Date(now.getTime() + 3600000) // 1 hour later
                    },
                    {
                        entityId: 'log2',
                        action: 'create',
                        timestamp: new Date(now.getTime() + 7200000) // 2 hours later
                    }
                ])
            });

            const result = await calculateGovernanceMetrics(new Date(), new Date());

            // Compliance rate = 2 compliant out of 3 = 66.67%
            expect(result.complianceRate).toBeCloseTo(66.67, 1);

            // Audit completion = 2 audited out of 3 = 66.67%
            expect(result.auditCompletion).toBeCloseTo(66.67, 1);

            // Data quality score should be calculated
            expect(result.dataQualityScore).toBeGreaterThan(0);
            expect(result.dataQualityScore).toBeLessThanOrEqual(100);

            // Average response time = (1 + 2) / 2 = 1.5 hours
            expect(result.averageResponseTime).toBeCloseTo(1.5, 1);
        });

        it('should return 100% metrics when no food logs exist', async () => {
            User.find.mockReturnValue({
                select: jest.fn().mockReturnValue({
                    lean: jest.fn().mockResolvedValue([{ _id: 'kitchen1' }])
                })
            });

            FoodLog.find.mockReturnValue({
                lean: jest.fn().mockResolvedValue([])
            });

            const result = await calculateGovernanceMetrics(new Date(), new Date());

            expect(result.complianceRate).toBe(100);
            expect(result.auditCompletion).toBe(100);
            expect(result.dataQualityScore).toBe(100);
            expect(result.averageResponseTime).toBe(0);
        });
    });

    describe('generateESGReport', () => {
        it('should generate complete ESG report with all metrics', async () => {
            // Mock all dependencies
            User.find.mockReturnValue({
                select: jest.fn().mockReturnValue({
                    lean: jest.fn().mockResolvedValue([{ _id: 'kitchen1' }])
                })
            });

            FoodLog.find.mockReturnValue({
                lean: jest.fn().mockResolvedValue([
                    {
                        _id: 'log1',
                        totalLeftover: 10,
                        emissionFactor: 2.5,
                        items: [{ name: 'Rice', quantityLeftover: 10, quantityCooked: 15 }],
                        mealType: 'lunch',
                        date: new Date(),
                        totalCooked: 15,
                        wastePercentage: 66.67,
                        createdAt: new Date()
                    }
                ])
            });

            Pickup.find.mockReturnValue({
                populate: jest.fn().mockReturnThis(),
                lean: jest.fn().mockResolvedValue([])
            });

            AuditLog.find.mockReturnValue({
                lean: jest.fn().mockResolvedValue([])
            });

            const startDate = new Date('2024-01-01');
            const endDate = new Date('2024-01-31');
            const filters = { region: 'California' };

            const result = await generateESGReport(startDate, endDate, filters);

            // Should have all three metric categories
            expect(result.environmental).toBeDefined();
            expect(result.social).toBeDefined();
            expect(result.governance).toBeDefined();

            // Should include filters
            expect(result.filters.region).toBe('California');
            expect(result.filters.startDate).toEqual(startDate);
            expect(result.filters.endDate).toEqual(endDate);

            // Should have generation timestamp
            expect(result.generatedAt).toBeInstanceOf(Date);
        });

        it('should handle filters with specific kitchen IDs', async () => {
            const kitchenIds = ['kitchen1', 'kitchen2'];

            FoodLog.find.mockReturnValue({
                lean: jest.fn().mockResolvedValue([])
            });

            Pickup.find.mockReturnValue({
                populate: jest.fn().mockReturnThis(),
                lean: jest.fn().mockResolvedValue([])
            });

            AuditLog.find.mockReturnValue({
                lean: jest.fn().mockResolvedValue([])
            });

            await generateESGReport(new Date(), new Date(), { kitchenIds });

            // Should use provided kitchen IDs directly
            expect(FoodLog.find).toHaveBeenCalledWith(
                expect.objectContaining({
                    kitchenId: { $in: kitchenIds }
                })
            );
        });
    });

    describe('checkCompliance', () => {
        it('should identify compliance gaps when metrics are below threshold', () => {
            const metrics = {
                environmental: {
                    totalWasteReduced: 50
                },
                social: {
                    mealsRedistributed: 30
                },
                governance: {
                    complianceRate: 75,
                    auditCompletion: 80,
                    dataQualityScore: 70
                }
            };

            const result = checkCompliance(metrics, { complianceRate: 85 });

            expect(result.status).toBe('warning');
            expect(result.threshold).toBe(85);
            expect(result.gaps.length).toBeGreaterThan(0);
            
            // Should have gap for compliance rate
            const complianceGap = result.gaps.find(g => g.description.includes('Compliance rate'));
            expect(complianceGap).toBeDefined();
            expect(complianceGap.severity).toBe('medium');
        });

        it('should return compliant status when all metrics are above threshold', () => {
            const metrics = {
                environmental: {
                    totalWasteReduced: 500
                },
                social: {
                    mealsRedistributed: 300
                },
                governance: {
                    complianceRate: 95,
                    auditCompletion: 90,
                    dataQualityScore: 92
                }
            };

            const result = checkCompliance(metrics, { complianceRate: 85 });

            expect(result.status).toBe('compliant');
            expect(result.gaps.length).toBe(0);
        });

        it('should mark as non_compliant when metrics are significantly below threshold', () => {
            const metrics = {
                environmental: {
                    totalWasteReduced: 100
                },
                social: {
                    mealsRedistributed: 50
                },
                governance: {
                    complianceRate: 70, // 15 points below threshold
                    auditCompletion: 85,
                    dataQualityScore: 85
                }
            };

            const result = checkCompliance(metrics, { complianceRate: 85 });

            expect(result.status).toBe('non_compliant');
            
            const complianceGap = result.gaps.find(g => g.description.includes('Compliance rate'));
            expect(complianceGap.severity).toBe('high');
        });

        it('should use default threshold of 85% when not provided', () => {
            const metrics = {
                governance: {
                    complianceRate: 80,
                    auditCompletion: 90,
                    dataQualityScore: 90
                }
            };

            const result = checkCompliance(metrics);

            expect(result.threshold).toBe(85);
            expect(result.gaps.length).toBeGreaterThan(0);
        });
    });

    describe('getComplianceTrends', () => {
        beforeEach(() => {
            // Mock the generateESGReport function calls
            User.find.mockReturnValue({
                select: jest.fn().mockReturnValue({
                    lean: jest.fn().mockResolvedValue([{ _id: 'kitchen1' }])
                })
            });

            FoodLog.find.mockReturnValue({
                lean: jest.fn().mockResolvedValue([
                    {
                        _id: 'log1',
                        items: [{ name: 'Rice', quantityCooked: 10 }],
                        mealType: 'lunch',
                        date: new Date(),
                        totalCooked: 10,
                        totalLeftover: 2,
                        createdAt: new Date()
                    }
                ])
            });

            Pickup.find.mockReturnValue({
                populate: jest.fn().mockReturnThis(),
                lean: jest.fn().mockResolvedValue([])
            });

            AuditLog.find.mockReturnValue({
                lean: jest.fn().mockResolvedValue([])
            });
        });

        it('should return monthly trends for the past 12 months', async () => {
            const result = await getComplianceTrends('monthly');

            expect(result).toBeInstanceOf(Array);
            expect(result.length).toBe(12);
            
            // Each trend should have period, complianceRate, and timestamp
            result.forEach(trend => {
                expect(trend.period).toBeDefined();
                expect(trend.complianceRate).toBeDefined();
                expect(trend.timestamp).toBeInstanceOf(Date);
            });
        });

        it('should return quarterly trends for the past 4 quarters', async () => {
            const result = await getComplianceTrends('quarterly');

            expect(result).toBeInstanceOf(Array);
            expect(result.length).toBe(4);
        });

        it('should return annual trends for the past 3 years', async () => {
            const result = await getComplianceTrends('annual');

            expect(result).toBeInstanceOf(Array);
            expect(result.length).toBe(3);
        });

        it('should apply region filter when provided', async () => {
            await getComplianceTrends('monthly', 'California');

            // Verify User.find was called with region filter
            expect(User.find).toHaveBeenCalledWith(
                expect.objectContaining({
                    'address.state': 'California'
                })
            );
        });
    });

    describe('getComplianceRecommendations', () => {
        const geminiService = require('../services/geminiService');

        beforeEach(() => {
            jest.clearAllMocks();
        });

        it('should return Gemini recommendations when service is available', async () => {
            geminiService.isAvailable.mockReturnValue(true);
            geminiService.generateESGRecommendations.mockResolvedValue([
                'Implement automated compliance monitoring',
                'Increase staff training on data quality'
            ]);

            const metrics = {
                governance: {
                    complianceRate: 80,
                    auditCompletion: 85,
                    dataQualityScore: 82
                }
            };

            const complianceData = {
                status: 'warning',
                gaps: [
                    { category: 'governance', description: 'Compliance rate below threshold', severity: 'medium' }
                ]
            };

            const result = await getComplianceRecommendations(metrics, complianceData);

            expect(result).toBeInstanceOf(Array);
            expect(result.length).toBeGreaterThan(0);
            expect(geminiService.generateESGRecommendations).toHaveBeenCalledWith(metrics);
        });

        it('should return fallback recommendations when Gemini is unavailable', async () => {
            geminiService.isAvailable.mockReturnValue(false);

            const metrics = {
                governance: {
                    complianceRate: 80,
                    auditCompletion: 85,
                    dataQualityScore: 82
                }
            };

            const complianceData = {
                status: 'warning',
                gaps: [
                    { category: 'governance', description: 'Compliance rate below threshold', severity: 'medium' }
                ]
            };

            const result = await getComplianceRecommendations(metrics, complianceData);

            expect(result).toBeInstanceOf(Array);
            expect(result.length).toBeGreaterThan(0);
            expect(geminiService.generateESGRecommendations).not.toHaveBeenCalled();
        });

        it('should return fallback recommendations on Gemini error', async () => {
            geminiService.isAvailable.mockReturnValue(true);
            geminiService.generateESGRecommendations.mockRejectedValue(new Error('API error'));

            const metrics = {
                governance: {
                    complianceRate: 80
                }
            };

            const complianceData = {
                status: 'warning',
                gaps: [
                    { category: 'governance', description: 'Compliance rate below threshold', severity: 'medium' }
                ]
            };

            const result = await getComplianceRecommendations(metrics, complianceData);

            expect(result).toBeInstanceOf(Array);
            expect(result.length).toBeGreaterThan(0);
        });
    });

    describe('generateComplianceAlert', () => {
        const Notification = require('../models/Notification');

        beforeEach(() => {
            jest.clearAllMocks();
            Notification.create = jest.fn().mockResolvedValue({
                _id: 'notification1',
                userId: 'gov1',
                type: 'compliance_alert',
                title: 'WARNING: Compliance Rate Below Threshold',
                message: 'Compliance rate has fallen below the 85% threshold.'
            });
        });

        it('should generate alert notifications for government users when status is warning', async () => {
            const metrics = {
                governance: {
                    complianceRate: 80
                }
            };

            const complianceData = {
                status: 'warning',
                threshold: 85,
                gaps: [
                    { category: 'governance', description: 'Compliance rate below threshold', severity: 'medium' }
                ]
            };

            const governmentUserIds = ['gov1', 'gov2'];

            const result = await generateComplianceAlert(metrics, complianceData, governmentUserIds);

            expect(result).toBeDefined();
            expect(result.title).toContain('WARNING');
            expect(result.severity).toBe('warning');
            expect(result.notificationCount).toBe(2);
            expect(Notification.create).toHaveBeenCalledTimes(2);
        });

        it('should generate critical alert when status is non_compliant', async () => {
            const metrics = {
                governance: {
                    complianceRate: 70
                }
            };

            const complianceData = {
                status: 'non_compliant',
                threshold: 85,
                gaps: [
                    { category: 'governance', description: 'Compliance rate below threshold', severity: 'high' }
                ]
            };

            const governmentUserIds = ['gov1'];

            const result = await generateComplianceAlert(metrics, complianceData, governmentUserIds);

            expect(result.title).toContain('CRITICAL');
            expect(result.severity).toBe('non_compliant');
        });

        it('should return null when status is compliant', async () => {
            const metrics = {
                governance: {
                    complianceRate: 95
                }
            };

            const complianceData = {
                status: 'compliant',
                threshold: 85,
                gaps: []
            };

            const governmentUserIds = ['gov1'];

            const result = await generateComplianceAlert(metrics, complianceData, governmentUserIds);

            expect(result).toBeNull();
            expect(Notification.create).not.toHaveBeenCalled();
        });

        it('should include gap information in alert message', async () => {
            const metrics = {
                governance: {
                    complianceRate: 75
                }
            };

            const complianceData = {
                status: 'non_compliant',
                threshold: 85,
                gaps: [
                    { category: 'governance', description: 'Compliance rate below threshold', severity: 'high' },
                    { category: 'governance', description: 'Data quality below threshold', severity: 'high' }
                ]
            };

            const governmentUserIds = ['gov1'];

            const result = await generateComplianceAlert(metrics, complianceData, governmentUserIds);

            expect(result.message).toContain('2 high-severity issue(s) detected');
            expect(result.message).toContain('Total gaps identified: 2');
        });

        it('should include compliance data in notification data field', async () => {
            const metrics = {
                governance: {
                    complianceRate: 80
                }
            };

            const complianceData = {
                status: 'warning',
                threshold: 85,
                gaps: [
                    { category: 'governance', description: 'Compliance rate below threshold', severity: 'medium' }
                ]
            };

            const governmentUserIds = ['gov1'];

            await generateComplianceAlert(metrics, complianceData, governmentUserIds);

            expect(Notification.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    userId: 'gov1',
                    type: 'compliance_alert',
                    data: expect.objectContaining({
                        complianceRate: 80,
                        threshold: 85,
                        status: 'warning',
                        gaps: complianceData.gaps
                    })
                })
            );
        });
    });
});
