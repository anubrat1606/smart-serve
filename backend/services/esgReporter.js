/**
 * ESG Reporter Service
 * Implements Requirements 7.1, 7.2, 7.3, 7.5 for AI Analytics & ESG Reporting
 * 
 * Aggregates Environmental, Social, and Governance metrics for ESG dashboard
 * and compliance reporting
 */

const FoodLog = require('../models/FoodLog');
const Pickup = require('../models/Pickup');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const ESGReport = require('../models/ESGReport');
const { CarbonCalculator } = require('./carbonCalculator');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');

/**
 * ESGReporter Service Class
 * Provides comprehensive ESG metrics aggregation and reporting
 */
class ESGReporter {
    constructor() {
        this.carbonCalculator = new CarbonCalculator();
    }

    /**
     * Generate compliance report for a reporting period
     * Requirement 8.1: Generate monthly, quarterly, and annual reports automatically
     * Requirement 8.2: Include waste volumes, carbon impact, redistribution statistics, biogas metrics
     * Requirement 8.3: Generate report within 24 hours of period end
     * Requirement 8.6: Include data validation checksums for audit verification
     * 
     * @param {string} period - Report period: 'monthly', 'quarterly', or 'annual'
     * @param {Date} endDate - End date of the reporting period
     * @param {Object} filters - Optional filters (region, institutionType, kitchenIds)
     * @param {string} userId - ID of user generating the report
     * @param {string} language - Report language: 'en', 'es', or 'fr' (default: 'en')
     * @returns {Promise<Object>} Generated report with reportId, metrics, checksum
     */
    async generateReport(period, endDate, filters = {}, userId = null, language = 'en') {
        try {
            // Calculate start date based on period
            const end = new Date(endDate);
            let start = new Date(end);

            switch (period) {
                case 'monthly':
                    start.setMonth(start.getMonth() - 1);
                    break;
                case 'quarterly':
                    start.setMonth(start.getMonth() - 3);
                    break;
                case 'annual':
                    start.setFullYear(start.getFullYear() - 1);
                    break;
                default:
                    throw new Error(`Invalid period: ${period}. Must be 'monthly', 'quarterly', or 'annual'`);
            }

            // Generate unique report ID
            const reportId = uuidv4();

            // Aggregate all ESG metrics for the reporting period
            const metrics = await this.getDashboardMetrics({
                ...filters,
                startDate: start,
                endDate: end
            });

            // Calculate checksum (SHA-256) for tamper detection
            const checksum = this._calculateChecksum({
                reportId,
                period,
                startDate: start,
                endDate: end,
                metrics
            });

            // Store report metadata in ESGReport collection
            const report = new ESGReport({
                reportId,
                period,
                startDate: start,
                endDate: end,
                generatedAt: new Date(),
                generatedBy: userId,
                language,
                filters: {
                    region: filters.region || null,
                    institutionType: filters.institutionType || null,
                    kitchenIds: filters.kitchenIds || []
                },
                metrics: {
                    environmental: metrics.environmental,
                    social: metrics.social,
                    governance: metrics.governance
                },
                checksum,
                status: 'completed'
            });

            await report.save();

            // Queue PDF generation job (placeholder - would integrate with Bull queue)
            // In a full implementation, this would enqueue a job to generate the PDF
            // await this._queuePDFGeneration(reportId);

            return {
                reportId,
                period,
                startDate: start,
                endDate: end,
                metrics: {
                    environmental: metrics.environmental,
                    social: metrics.social,
                    governance: metrics.governance
                },
                generatedAt: report.generatedAt,
                checksum,
                status: 'completed'
            };
        } catch (error) {
            console.error('Error generating ESG report:', error);
            throw error;
        }
    }

    /**
     * Calculate SHA-256 checksum for report data
     * Used for tamper detection and audit verification
     * 
     * @private
     * @param {Object} reportData - Report data to hash
     * @returns {string} SHA-256 checksum
     */
    _calculateChecksum(reportData) {
        // Must match reportExportService.calculateChecksum exactly so export verification passes
        const dataString = JSON.stringify({
            reportId: reportData.reportId,
            period:   reportData.period,
            startDate: reportData.startDate,
            endDate:   reportData.endDate,
            metrics:   reportData.metrics
        });
        return crypto.createHash('sha256').update(dataString).digest('hex');
    }

    /**
     * Queue PDF generation job
     * Placeholder for Bull queue integration
     * 
     * @private
     * @param {string} reportId - Report ID to generate PDF for
     * @returns {Promise<void>}
     */
    async _queuePDFGeneration(reportId) {
        // TODO: Integrate with Bull queue when infrastructure is set up
        // const pdfQueue = require('../queues/pdfQueue');
        // await pdfQueue.add('generate-report-pdf', { reportId });
        console.log(`PDF generation queued for report: ${reportId}`);
    }

    /**
     * Get ESG dashboard metrics with filtering support
     * Requirement 7.1: Display environmental metrics
     * Requirement 7.2: Display social impact metrics
     * Requirement 7.3: Display governance metrics
     * Requirement 7.5: Support filtering by region, institution type, time period
     * 
     * @param {Object} filters - Query filters
     * @param {string} filters.region - Optional region filter
     * @param {string} filters.institutionType - Optional institution type filter
     * @param {Date} filters.startDate - Start date for metrics
     * @param {Date} filters.endDate - End date for metrics
     * @returns {Promise<Object>} ESG dashboard metrics
     */
    async getDashboardMetrics(filters = {}) {
        const { region, institutionType, startDate, endDate } = filters;

        try {
            // Build kitchen query based on filters
            const kitchenQuery = { role: 'kitchen' };
            
            if (region) {
                kitchenQuery['address.state'] = region;
            }
            
            if (institutionType) {
                // Match institution type in organization name (simple approach)
                kitchenQuery.organization = new RegExp(institutionType, 'i');
            }

            // Get filtered kitchens
            const kitchens = await User.find(kitchenQuery).select('_id').lean();
            const kitchenIds = kitchens.map(k => k._id);

            // Aggregate metrics in parallel
            const [environmental, social, governance] = await Promise.all([
                this._aggregateEnvironmentalMetrics(kitchenIds, startDate, endDate),
                this._aggregateSocialMetrics(kitchenIds, startDate, endDate),
                this._aggregateGovernanceMetrics(kitchenIds, startDate, endDate)
            ]);

            // Calculate trends (month-over-month)
            const trends = await this._calculateTrends(kitchenIds, startDate, endDate);

            return {
                environmental,
                social,
                governance,
                trends,
                filters: {
                    region: region || 'all',
                    institutionType: institutionType || 'all',
                    startDate: startDate || null,
                    endDate: endDate || null
                },
                generatedAt: new Date()
            };
        } catch (error) {
            console.error('Error generating ESG dashboard metrics:', error);
            throw error;
        }
    }

    /**
     * Aggregate environmental metrics
     * Requirement 7.1: Environmental metrics including waste reduced, CO₂e avoided, biogas energy
     * 
     * @private
     * @param {Array} kitchenIds - Array of kitchen IDs
     * @param {Date} startDate - Start date
     * @param {Date} endDate - End date
     * @returns {Promise<Object>} Environmental metrics
     */
    async _aggregateEnvironmentalMetrics(kitchenIds, startDate, endDate) {
        // Handle empty kitchen list
        if (!kitchenIds || kitchenIds.length === 0) {
            return {
                totalWasteReduced: 0,
                carbonEmissionsAvoided: 0,
                biogasEnergyGenerated: 0,
                waterSaved: 0,
                breakdown: []
            };
        }

        const query = {
            kitchenId: { $in: kitchenIds }
        };

        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) query.createdAt.$gte = new Date(startDate);
            if (endDate) query.createdAt.$lte = new Date(endDate);
        }

        // Get all food logs for the period
        const foodLogs = await FoodLog.find(query).lean();

        // Handle empty food logs
        if (!foodLogs || foodLogs.length === 0) {
            return {
                totalWasteReduced: 0,
                carbonEmissionsAvoided: 0,
                biogasEnergyGenerated: 0,
                waterSaved: 0,
                breakdown: []
            };
        }

        let totalWasteReduced = 0;
        let carbonEmissionsAvoided = 0;
        let biogasEnergyGenerated = 0;
        let waterSaved = 0;

        for (const log of foodLogs) {
            // Total waste reduced (leftover food)
            totalWasteReduced += log.totalLeftover || 0;

            // Carbon emissions avoided (from stored carbonImpact)
            carbonEmissionsAvoided += log.carbonImpact || 0;

            // Biogas energy generated (estimate: 0.5 kWh per kg of organic waste)
            // Assuming all leftover food can be converted to biogas
            biogasEnergyGenerated += (log.totalLeftover || 0) * 0.5;

            // Water saved (estimate: 1500 liters per kg of food waste avoided)
            waterSaved += (log.totalLeftover || 0) * 1500;
        }

        // Create breakdown by food category
        const breakdown = await this._createEnvironmentalBreakdown(foodLogs);

        return {
            totalWasteReduced: Math.round(totalWasteReduced * 100) / 100,
            carbonEmissionsAvoided: Math.round(carbonEmissionsAvoided * 100) / 100,
            biogasEnergyGenerated: Math.round(biogasEnergyGenerated * 100) / 100,
            waterSaved: Math.round(waterSaved),
            breakdown
        };
    }

    /**
     * Create environmental metrics breakdown by category
     * 
     * @private
     * @param {Array} foodLogs - Array of food log documents
     * @returns {Array} Breakdown by category
     */
    async _createEnvironmentalBreakdown(foodLogs) {
        const categoryTotals = {};

        for (const log of foodLogs) {
            if (log.items && log.items.length > 0) {
                for (const item of log.items) {
                    const category = item.name.toLowerCase();
                    if (!categoryTotals[category]) {
                        categoryTotals[category] = {
                            wasteKg: 0,
                            co2e: 0
                        };
                    }
                    categoryTotals[category].wasteKg += item.quantityLeftover || 0;
                    // Distribute carbon impact proportionally
                    categoryTotals[category].co2e += (log.carbonImpact || 0) / log.items.length;
                }
            }
        }

        return Object.entries(categoryTotals).map(([category, data]) => ({
            category,
            value: Math.round(data.wasteKg * 100) / 100,
            unit: 'kg',
            co2e: Math.round(data.co2e * 100) / 100
        }));
    }

    /**
     * Aggregate social impact metrics
     * Requirement 7.2: Social metrics including meals redistributed, people served, 
     *                   NGO partnerships, communities reached
     * 
     * @private
     * @param {Array} kitchenIds - Array of kitchen IDs
     * @param {Date} startDate - Start date
     * @param {Date} endDate - End date
     * @returns {Promise<Object>} Social metrics
     */
    async _aggregateSocialMetrics(kitchenIds, startDate, endDate) {
        // Handle empty kitchen list
        if (!kitchenIds || kitchenIds.length === 0) {
            return {
                mealsRedistributed: 0,
                peopleServed: 0,
                ngoPartnerships: 0,
                communitiesReached: 0,
                breakdown: []
            };
        }

        const query = {
            kitchenId: { $in: kitchenIds },
            status: 'delivered'
        };

        if (startDate || endDate) {
            query.deliveredAt = {};
            if (startDate) query.deliveredAt.$gte = new Date(startDate);
            if (endDate) query.deliveredAt.$lte = new Date(endDate);
        }

        // Get all delivered pickups
        const pickups = await Pickup.find(query)
            .populate('surplusId')
            .populate('ngoId')
            .lean();

        // Handle empty pickups
        if (!pickups || pickups.length === 0) {
            return {
                mealsRedistributed: 0,
                peopleServed: 0,
                ngoPartnerships: 0,
                communitiesReached: 0,
                breakdown: []
            };
        }

        let mealsRedistributed = 0;
        let peopleServed = 0;
        const ngoSet = new Set();
        const communitySet = new Set();
        const ngoBreakdown = {};

        for (const pickup of pickups) {
            if (pickup.surplusId && pickup.surplusId.foodItems) {
                // Calculate total food weight
                let totalWeight = 0;
                for (const item of pickup.surplusId.foodItems) {
                    totalWeight += item.quantity || item.weight || 0;
                }

                // Calculate meals (standard: 0.4 kg per meal)
                const meals = totalWeight / 0.4;
                mealsRedistributed += meals;
                peopleServed += meals; // Assuming 1 meal per person

                // Track NGO partnerships
                if (pickup.ngoId) {
                    ngoSet.add(pickup.ngoId._id.toString());

                    // Track community (using NGO's city)
                    if (pickup.ngoId.address && pickup.ngoId.address.city) {
                        communitySet.add(pickup.ngoId.address.city);
                    }

                    // Build NGO breakdown
                    const ngoId = pickup.ngoId._id.toString();
                    if (!ngoBreakdown[ngoId]) {
                        ngoBreakdown[ngoId] = {
                            ngoId: pickup.ngoId._id,
                            ngoName: pickup.ngoId.organization,
                            mealsProvided: 0,
                            region: pickup.ngoId.address?.state || 'Unknown'
                        };
                    }
                    ngoBreakdown[ngoId].mealsProvided += meals;
                }
            }
        }

        return {
            mealsRedistributed: Math.round(mealsRedistributed),
            peopleServed: Math.round(peopleServed),
            ngoPartnerships: ngoSet.size,
            communitiesReached: communitySet.size,
            breakdown: Object.values(ngoBreakdown).map(ngo => ({
                ngoId: ngo.ngoId,
                ngoName: ngo.ngoName,
                mealsProvided: Math.round(ngo.mealsProvided),
                region: ngo.region
            }))
        };
    }

    /**
     * Aggregate governance metrics
     * Requirement 7.3: Governance metrics including compliance rate, audit completion, 
     *                   data quality score
     * 
     * @private
     * @param {Array} kitchenIds - Array of kitchen IDs
     * @param {Date} startDate - Start date
     * @param {Date} endDate - End date
     * @returns {Promise<Object>} Governance metrics
     */
    async _aggregateGovernanceMetrics(kitchenIds, startDate, endDate) {
        // Handle empty kitchen list
        if (!kitchenIds || kitchenIds.length === 0) {
            return {
                complianceRate: 100,
                auditCompletion: 100,
                dataQualityScore: 100,
                averageResponseTime: 0,
                issuesResolved: 0
            };
        }

        const dateQuery = {};
        if (startDate || endDate) {
            if (startDate) dateQuery.$gte = new Date(startDate);
            if (endDate) dateQuery.$lte = new Date(endDate);
        }

        // Get food logs for compliance calculation
        const foodLogsQuery = {
            kitchenId: { $in: kitchenIds }
        };
        if (Object.keys(dateQuery).length > 0) {
            foodLogsQuery.createdAt = dateQuery;
        }

        const foodLogs = await FoodLog.find(foodLogsQuery).lean();

        // Handle empty food logs
        if (!foodLogs || foodLogs.length === 0) {
            return {
                complianceRate: 100,
                auditCompletion: 100,
                dataQualityScore: 100,
                averageResponseTime: 0,
                issuesResolved: 0
            };
        }

        // Calculate compliance rate (percentage of logs with complete data)
        let compliantLogs = 0;
        for (const log of foodLogs) {
            // Check if log has all required fields
            const isCompliant = log.items && 
                               log.items.length > 0 && 
                               log.mealType && 
                               log.date &&
                               log.totalCooked > 0;
            if (isCompliant) compliantLogs++;
        }

        const complianceRate = foodLogs.length > 0 
            ? (compliantLogs / foodLogs.length) * 100 
            : 100;

        // Get audit logs for audit completion
        const auditLogsQuery = {
            entityType: 'FoodLog',
            entityId: { $in: foodLogs.map(log => log._id) }
        };
        if (Object.keys(dateQuery).length > 0) {
            auditLogsQuery.timestamp = dateQuery;
        }

        const auditLogs = await AuditLog.find(auditLogsQuery).lean();

        // Calculate audit completion (percentage of food logs with audit trail)
        const logsWithAudit = new Set(auditLogs.map(a => a.entityId.toString()));
        const auditCompletion = foodLogs.length > 0 
            ? (logsWithAudit.size / foodLogs.length) * 100 
            : 100;

        // Calculate data quality score
        const dataQualityScore = await this._calculateDataQualityScore(foodLogs);

        // Calculate average response time (time between log creation and audit)
        let totalResponseTime = 0;
        let responseTimeCount = 0;

        for (const log of foodLogs) {
            const logAudits = auditLogs.filter(a => 
                a.entityId.toString() === log._id.toString() && 
                a.action === 'create'
            );
            
            if (logAudits.length > 0) {
                const responseTime = (logAudits[0].timestamp - log.createdAt) / (1000 * 60 * 60); // hours
                if (responseTime >= 0) {
                    totalResponseTime += responseTime;
                    responseTimeCount++;
                }
            }
        }

        const averageResponseTime = responseTimeCount > 0 
            ? totalResponseTime / responseTimeCount 
            : 0;

        // Count issues resolved (anomalies that were flagged and later resolved)
        const issuesResolved = foodLogs.filter(log => 
            log.anomalyDetected && log.flaggedForReview
        ).length;

        return {
            complianceRate: Math.round(complianceRate * 100) / 100,
            auditCompletion: Math.round(auditCompletion * 100) / 100,
            dataQualityScore: Math.round(dataQualityScore * 100) / 100,
            averageResponseTime: Math.round(averageResponseTime * 100) / 100,
            issuesResolved
        };
    }

    /**
     * Calculate data quality score based on completeness, timeliness, and consistency
     * 
     * @private
     * @param {Array} foodLogs - Array of food log documents
     * @returns {number} Data quality score (0-100)
     */
    async _calculateDataQualityScore(foodLogs) {
        if (foodLogs.length === 0) return 100;

        let completenessScore = 0;
        let timelinessScore = 0;
        let consistencyScore = 0;

        for (const log of foodLogs) {
            // Completeness: Check if all required fields are present
            const requiredFields = ['items', 'mealType', 'date', 'totalCooked', 'totalLeftover'];
            const presentFields = requiredFields.filter(field => {
                if (field === 'items') return log.items && log.items.length > 0;
                return log[field] !== null && log[field] !== undefined;
            });
            completenessScore += (presentFields.length / requiredFields.length) * 100;

            // Timeliness: Check if log was created on the same day as the meal
            const logDate = new Date(log.createdAt);
            const mealDate = new Date(log.date);
            const daysDiff = Math.abs((logDate - mealDate) / (1000 * 60 * 60 * 24));
            timelinessScore += daysDiff <= 1 ? 100 : Math.max(0, 100 - (daysDiff * 10));

            // Consistency: Check if data is logically consistent
            let consistencyChecks = 0;
            let passedChecks = 0;

            // Check 1: leftover <= cooked
            consistencyChecks++;
            if (log.totalLeftover <= log.totalCooked) passedChecks++;

            // Check 2: waste percentage is calculated correctly
            consistencyChecks++;
            const expectedWaste = log.totalCooked > 0 
                ? (log.totalLeftover / log.totalCooked) * 100 
                : 0;
            if (Math.abs(log.wastePercentage - expectedWaste) < 0.1) passedChecks++;

            // Check 3: items sum matches totals
            if (log.items && log.items.length > 0) {
                consistencyChecks++;
                const itemsTotal = log.items.reduce((sum, item) => sum + item.quantityCooked, 0);
                if (Math.abs(itemsTotal - log.totalCooked) < 0.1) passedChecks++;
            }

            consistencyScore += (passedChecks / consistencyChecks) * 100;
        }

        // Calculate weighted average
        const avgCompleteness = completenessScore / foodLogs.length;
        const avgTimeliness = timelinessScore / foodLogs.length;
        const avgConsistency = consistencyScore / foodLogs.length;

        // Weighted score: 40% completeness, 30% timeliness, 30% consistency
        return (avgCompleteness * 0.4) + (avgTimeliness * 0.3) + (avgConsistency * 0.3);
    }

    /**
     * Calculate month-over-month trends for key metrics
     * 
     * @private
     * @param {Array} kitchenIds - Array of kitchen IDs
     * @param {Date} startDate - Start date
     * @param {Date} endDate - End date
     * @returns {Promise<Object>} Trend data
     */
    async _calculateTrends(kitchenIds, startDate, endDate) {
        // Calculate current period metrics
        const currentMetrics = await this.getDashboardMetrics({
            startDate,
            endDate
        });

        // Calculate previous period (same duration before startDate)
        if (!startDate || !endDate) {
            return {
                wasteReduction: 0,
                carbonReduction: 0,
                mealsIncrease: 0
            };
        }

        const periodDuration = new Date(endDate) - new Date(startDate);
        const prevStartDate = new Date(new Date(startDate) - periodDuration);
        const prevEndDate = new Date(startDate);

        const previousMetrics = await this.getDashboardMetrics({
            startDate: prevStartDate,
            endDate: prevEndDate
        });

        // Calculate percentage changes
        const wasteReduction = this._calculatePercentageChange(
            previousMetrics.environmental.totalWasteReduced,
            currentMetrics.environmental.totalWasteReduced
        );

        const carbonReduction = this._calculatePercentageChange(
            previousMetrics.environmental.carbonEmissionsAvoided,
            currentMetrics.environmental.carbonEmissionsAvoided
        );

        const mealsIncrease = this._calculatePercentageChange(
            previousMetrics.social.mealsRedistributed,
            currentMetrics.social.mealsRedistributed
        );

        return {
            wasteReduction: Math.round(wasteReduction * 100) / 100,
            carbonReduction: Math.round(carbonReduction * 100) / 100,
            mealsIncrease: Math.round(mealsIncrease * 100) / 100
        };
    }

    /**
     * Calculate percentage change between two values
     * 
     * @private
     * @param {number} oldValue - Previous value
     * @param {number} newValue - Current value
     * @returns {number} Percentage change
     */
    _calculatePercentageChange(oldValue, newValue) {
        if (oldValue === 0) return newValue > 0 ? 100 : 0;
        return ((newValue - oldValue) / oldValue) * 100;
    }
}

module.exports = ESGReporter;
