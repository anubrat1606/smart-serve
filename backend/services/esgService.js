/**
 * ESG Service
 * Implements Requirements 5.2, 5.3, 5.4, 5.8 for ESG Metric Calculations
 * 
 * Provides focused metric calculation functions for Environmental, Social, and Governance metrics
 * that can be used by esgReporter and other services.
 */

const FoodLog = require('../models/FoodLog');
const Pickup = require('../models/Pickup');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

/**
 * Calculate environmental metrics
 * Requirement 5.2: Calculate environmental metrics with formulas
 * 
 * Formulas:
 * - Waste reduced: Sum of surplus food redistributed (kg)
 * - Carbon emissions avoided: waste × emission factor (kg CO2e)
 * - Biogas energy: waste × conversion factor (0.5 kWh/kg)
 * - Water saved: waste × water footprint (1500 liters/kg)
 * 
 * @param {Date} startDate - Start date for metrics
 * @param {Date} endDate - End date for metrics
 * @param {Object} filters - Optional filters (region, institutionType, kitchenIds)
 * @returns {Promise<Object>} Environmental metrics
 */
async function calculateEnvironmentalMetrics(startDate, endDate, filters = {}) {
    try {
        // Get filtered kitchen IDs
        const kitchenIds = await _getFilteredKitchenIds(filters);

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

        // Build query for food logs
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

        // Calculate metrics using formulas
        let totalWasteReduced = 0;
        let carbonEmissionsAvoided = 0;
        let biogasEnergyGenerated = 0;
        let waterSaved = 0;

        const categoryBreakdown = {};

        for (const log of foodLogs) {
            const wasteAmount = log.totalLeftover || 0;
            const emissionFactor = log.emissionFactor || 2.53; // Default FAO/UNEP factor

            // Formula 1: Waste reduced (kg)
            totalWasteReduced += wasteAmount;

            // Formula 2: Carbon emissions avoided = waste × emission factor (kg CO2e)
            carbonEmissionsAvoided += wasteAmount * emissionFactor;

            // Formula 3: Biogas energy = waste × conversion factor (0.5 kWh/kg)
            biogasEnergyGenerated += wasteAmount * 0.5;

            // Formula 4: Water saved = waste × water footprint (1500 liters/kg)
            waterSaved += wasteAmount * 1500;

            // Create breakdown by food category
            if (log.items && log.items.length > 0) {
                for (const item of log.items) {
                    const category = item.name.toLowerCase();
                    if (!categoryBreakdown[category]) {
                        categoryBreakdown[category] = {
                            wasteKg: 0,
                            co2e: 0
                        };
                    }
                    const itemWaste = item.quantityLeftover || 0;
                    categoryBreakdown[category].wasteKg += itemWaste;
                    categoryBreakdown[category].co2e += itemWaste * emissionFactor;
                }
            }
        }

        // Format breakdown
        const breakdown = Object.entries(categoryBreakdown).map(([category, data]) => ({
            category,
            value: Math.round(data.wasteKg * 100) / 100,
            unit: 'kg',
            co2e: Math.round(data.co2e * 100) / 100
        }));

        return {
            totalWasteReduced: Math.round(totalWasteReduced * 100) / 100,
            carbonEmissionsAvoided: Math.round(carbonEmissionsAvoided * 100) / 100,
            biogasEnergyGenerated: Math.round(biogasEnergyGenerated * 100) / 100,
            waterSaved: Math.round(waterSaved),
            breakdown
        };
    } catch (error) {
        console.error('Error calculating environmental metrics:', error);
        throw error;
    }
}

/**
 * Calculate social metrics
 * Requirement 5.3: Calculate social impact metrics
 * 
 * Metrics:
 * - Meals redistributed: Count of completed pickups
 * - People served: Meals redistributed × average serving size
 * - NGO partnerships: Count of active NGO partners
 * - Communities reached: Unique regions served
 * 
 * @param {Date} startDate - Start date for metrics
 * @param {Date} endDate - End date for metrics
 * @param {Object} filters - Optional filters (region, institutionType, kitchenIds)
 * @returns {Promise<Object>} Social metrics
 */
async function calculateSocialMetrics(startDate, endDate, filters = {}) {
    try {
        // Get filtered kitchen IDs
        const kitchenIds = await _getFilteredKitchenIds(filters);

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

        // Build query for delivered pickups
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
                
                // People served = meals (assuming 1 meal per person)
                peopleServed += meals;

                // Track NGO partnerships
                if (pickup.ngoId) {
                    ngoSet.add(pickup.ngoId._id.toString());

                    // Track communities (using NGO's city)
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
    } catch (error) {
        console.error('Error calculating social metrics:', error);
        throw error;
    }
}

/**
 * Calculate governance metrics
 * Requirement 5.4: Calculate governance metrics
 * 
 * Metrics:
 * - Compliance rate: (Compliant actions / Total actions) × 100
 * - Audit completion: (Completed audits / Required audits) × 100
 * - Data quality score: (Valid records / Total records) × 100
 * - Average response time: Mean time from listing to pickup (hours)
 * 
 * @param {Date} startDate - Start date for metrics
 * @param {Date} endDate - End date for metrics
 * @param {Object} filters - Optional filters (region, institutionType, kitchenIds)
 * @returns {Promise<Object>} Governance metrics
 */
async function calculateGovernanceMetrics(startDate, endDate, filters = {}) {
    try {
        // Get filtered kitchen IDs
        const kitchenIds = await _getFilteredKitchenIds(filters);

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

        // Build query for food logs
        const foodLogsQuery = {
            kitchenId: { $in: kitchenIds }
        };

        if (startDate || endDate) {
            foodLogsQuery.createdAt = {};
            if (startDate) foodLogsQuery.createdAt.$gte = new Date(startDate);
            if (endDate) foodLogsQuery.createdAt.$lte = new Date(endDate);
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

        // Calculate compliance rate: (Compliant actions / Total actions) × 100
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

        // Get audit logs for audit completion calculation
        const auditLogsQuery = {
            entityType: 'FoodLog',
            entityId: { $in: foodLogs.map(log => log._id) }
        };

        if (startDate || endDate) {
            auditLogsQuery.timestamp = {};
            if (startDate) auditLogsQuery.timestamp.$gte = new Date(startDate);
            if (endDate) auditLogsQuery.timestamp.$lte = new Date(endDate);
        }

        const auditLogs = await AuditLog.find(auditLogsQuery).lean();

        // Calculate audit completion: (Completed audits / Required audits) × 100
        const logsWithAudit = new Set(auditLogs.map(a => a.entityId.toString()));
        const auditCompletion = foodLogs.length > 0 
            ? (logsWithAudit.size / foodLogs.length) * 100 
            : 100;

        // Calculate data quality score: (Valid records / Total records) × 100
        const dataQualityScore = _calculateDataQualityScore(foodLogs);

        // Calculate average response time: Mean time from listing to pickup (hours)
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
    } catch (error) {
        console.error('Error calculating governance metrics:', error);
        throw error;
    }
}

/**
 * Generate comprehensive ESG report
 * Aggregates all metrics (environmental, social, governance)
 * 
 * @param {Date} startDate - Start date for report
 * @param {Date} endDate - End date for report
 * @param {Object} filters - Optional filters (region, institutionType, kitchenIds)
 * @returns {Promise<Object>} Complete ESG report with all metrics
 */
async function generateESGReport(startDate, endDate, filters = {}) {
    try {
        // Calculate all metrics in parallel
        const [environmental, social, governance] = await Promise.all([
            calculateEnvironmentalMetrics(startDate, endDate, filters),
            calculateSocialMetrics(startDate, endDate, filters),
            calculateGovernanceMetrics(startDate, endDate, filters)
        ]);

        return {
            environmental,
            social,
            governance,
            filters: {
                region: filters.region || 'all',
                institutionType: filters.institutionType || 'all',
                kitchenIds: filters.kitchenIds || [],
                startDate: startDate || null,
                endDate: endDate || null
            },
            generatedAt: new Date()
        };
    } catch (error) {
        console.error('Error generating ESG report:', error);
        throw error;
    }
}

/**
 * Get filtered kitchen IDs based on filters
 * Requirement 5.8: Support filtering by region, institution type, and kitchen IDs
 * 
 * @private
 * @param {Object} filters - Filter criteria
 * @returns {Promise<Array>} Array of kitchen IDs
 */
async function _getFilteredKitchenIds(filters = {}) {
    const { region, institutionType, kitchenIds } = filters;

    // If specific kitchen IDs are provided, use them directly
    if (kitchenIds && kitchenIds.length > 0) {
        return kitchenIds;
    }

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
    return kitchens.map(k => k._id);
}

/**
 * Calculate data quality score based on completeness, timeliness, and consistency
 * 
 * @private
 * @param {Array} foodLogs - Array of food log documents
 * @returns {number} Data quality score (0-100)
 */
function _calculateDataQualityScore(foodLogs) {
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
        if (Math.abs((log.wastePercentage || 0) - expectedWaste) < 0.1) passedChecks++;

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
 * Check compliance against thresholds
 * Requirement 7.1: Analyze existing ESG metrics to identify compliance gaps
 * 
 * @param {Object} metrics - ESG metrics object with environmental, social, governance
 * @param {Object} thresholds - Threshold values (default 85% for compliance rate)
 * @returns {Object} Compliance status and gaps
 */
function checkCompliance(metrics, thresholds = {}) {
    const defaultThreshold = thresholds.complianceRate || 85;
    
    const gaps = [];
    let overallStatus = 'compliant';
    
    // Check governance compliance rate
    if (metrics.governance && metrics.governance.complianceRate < defaultThreshold) {
        gaps.push({
            category: 'governance',
            description: `Compliance rate (${metrics.governance.complianceRate.toFixed(2)}%) is below threshold (${defaultThreshold}%)`,
            severity: metrics.governance.complianceRate < defaultThreshold - 10 ? 'high' : 'medium'
        });
        overallStatus = metrics.governance.complianceRate < defaultThreshold - 10 ? 'non_compliant' : 'warning';
    }
    
    // Check audit completion
    if (metrics.governance && metrics.governance.auditCompletion < defaultThreshold) {
        gaps.push({
            category: 'governance',
            description: `Audit completion (${metrics.governance.auditCompletion.toFixed(2)}%) is below threshold (${defaultThreshold}%)`,
            severity: metrics.governance.auditCompletion < defaultThreshold - 10 ? 'high' : 'medium'
        });
        if (overallStatus === 'compliant') {
            overallStatus = 'warning';
        }
    }
    
    // Check data quality score
    if (metrics.governance && metrics.governance.dataQualityScore < defaultThreshold) {
        gaps.push({
            category: 'governance',
            description: `Data quality score (${metrics.governance.dataQualityScore.toFixed(2)}%) is below threshold (${defaultThreshold}%)`,
            severity: metrics.governance.dataQualityScore < defaultThreshold - 10 ? 'high' : 'medium'
        });
        if (overallStatus === 'compliant') {
            overallStatus = 'warning';
        }
    }
    
    // Check environmental metrics - flag if waste reduction is too low
    if (metrics.environmental && metrics.environmental.totalWasteReduced < 100) {
        gaps.push({
            category: 'environmental',
            description: `Total waste reduced (${metrics.environmental.totalWasteReduced.toFixed(2)} kg) is below expected levels`,
            severity: 'low'
        });
    }
    
    // Check social metrics - flag if meals redistributed is too low
    if (metrics.social && metrics.social.mealsRedistributed < 50) {
        gaps.push({
            category: 'social',
            description: `Meals redistributed (${metrics.social.mealsRedistributed}) is below expected levels`,
            severity: 'low'
        });
    }
    
    return {
        status: overallStatus,
        threshold: defaultThreshold,
        gaps
    };
}

/**
 * Get compliance trends over time
 * Requirement 7.3: Track compliance trends over monthly, quarterly, and annual periods
 * 
 * @param {string} period - Period type: 'monthly', 'quarterly', 'annual'
 * @param {string} region - Optional region filter
 * @returns {Promise<Array>} Array of compliance trends
 */
async function getComplianceTrends(period = 'monthly', region = null) {
    try {
        const trends = [];
        const now = new Date();
        let periodsToCheck = 12; // Default to 12 months
        
        if (period === 'quarterly') {
            periodsToCheck = 4; // 4 quarters
        } else if (period === 'annual') {
            periodsToCheck = 3; // 3 years
        }
        
        for (let i = 0; i < periodsToCheck; i++) {
            let startDate, endDate, periodLabel;
            
            if (period === 'monthly') {
                startDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
                endDate = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
                periodLabel = startDate.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
            } else if (period === 'quarterly') {
                const quarter = Math.floor(now.getMonth() / 3) - i;
                const year = now.getFullYear() + Math.floor(quarter / 4);
                const q = ((quarter % 4) + 4) % 4;
                startDate = new Date(year, q * 3, 1);
                endDate = new Date(year, q * 3 + 3, 0);
                periodLabel = `Q${q + 1} ${year}`;
            } else { // annual
                startDate = new Date(now.getFullYear() - i, 0, 1);
                endDate = new Date(now.getFullYear() - i, 11, 31);
                periodLabel = `${now.getFullYear() - i}`;
            }
            
            // Get metrics for this period
            const filters = region ? { region } : {};
            const metrics = await generateESGReport(startDate, endDate, filters);
            
            trends.push({
                period: periodLabel,
                complianceRate: metrics.governance.complianceRate,
                timestamp: startDate
            });
        }
        
        // Reverse to show oldest to newest
        return trends.reverse();
    } catch (error) {
        console.error('Error getting compliance trends:', error);
        throw error;
    }
}

/**
 * Get compliance recommendations using Gemini AI
 * Requirement 7.7: Integrate Gemini AI for compliance improvement suggestions
 * 
 * @param {Object} metrics - ESG metrics object
 * @param {Object} complianceData - Compliance status and gaps
 * @returns {Promise<Array>} Array of AI-generated recommendations
 */
async function getComplianceRecommendations(metrics, complianceData) {
    try {
        // Check if Gemini service is available
        const geminiService = require('./geminiService');
        
        if (!geminiService.isAvailable()) {
            // Return fallback recommendations if Gemini is not available
            return _getFallbackRecommendations(complianceData);
        }
        
        // Use Gemini to generate recommendations
        const recommendations = await geminiService.generateESGRecommendations(metrics);
        
        return recommendations;
    } catch (error) {
        console.error('Error getting compliance recommendations:', error);
        // Return fallback recommendations on error
        return _getFallbackRecommendations(complianceData);
    }
}

/**
 * Generate compliance alert notification
 * Requirement 7.4: Generate alerts when compliance rate falls below threshold
 * 
 * @param {Object} metrics - ESG metrics object
 * @param {Object} complianceData - Compliance status and gaps
 * @param {Array} governmentUserIds - Array of government user IDs to notify
 * @returns {Promise<Object>} Alert notification data
 */
async function generateComplianceAlert(metrics, complianceData, governmentUserIds) {
    try {
        const Notification = require('../models/Notification');
        
        // Only generate alert if status is warning or non_compliant
        if (complianceData.status === 'compliant') {
            return null;
        }
        
        // Create alert message
        const severity = complianceData.status === 'non_compliant' ? 'CRITICAL' : 'WARNING';
        const title = `${severity}: Compliance Rate Below Threshold`;
        
        let message = `Compliance rate has fallen below the ${complianceData.threshold}% threshold. `;
        
        if (complianceData.gaps.length > 0) {
            const highSeverityGaps = complianceData.gaps.filter(g => g.severity === 'high');
            if (highSeverityGaps.length > 0) {
                message += `${highSeverityGaps.length} high-severity issue(s) detected. `;
            }
            message += `Total gaps identified: ${complianceData.gaps.length}.`;
        }
        
        // Create notifications for all government users
        const notifications = [];
        for (const userId of governmentUserIds) {
            const notification = await Notification.create({
                userId,
                type: 'compliance_alert',
                title,
                message,
                data: {
                    complianceRate: metrics.governance.complianceRate,
                    threshold: complianceData.threshold,
                    status: complianceData.status,
                    gaps: complianceData.gaps,
                    timestamp: new Date()
                }
            });
            notifications.push(notification);
        }
        
        return {
            title,
            message,
            severity: complianceData.status,
            notificationCount: notifications.length,
            notifications
        };
    } catch (error) {
        console.error('Error generating compliance alert:', error);
        throw error;
    }
}

/**
 * Get fallback recommendations when Gemini is unavailable
 * 
 * @private
 * @param {Object} complianceData - Compliance status and gaps
 * @returns {Array} Array of fallback recommendations
 */
function _getFallbackRecommendations(complianceData) {
    const recommendations = [];
    
    if (!complianceData.gaps || complianceData.gaps.length === 0) {
        return ['Continue maintaining current compliance standards.'];
    }
    
    for (const gap of complianceData.gaps) {
        if (gap.category === 'governance') {
            if (gap.description.includes('Compliance rate')) {
                recommendations.push('Implement regular compliance training for kitchen staff to improve adherence to food logging standards.');
                recommendations.push('Establish a compliance review process with weekly audits of food logs.');
            } else if (gap.description.includes('Audit completion')) {
                recommendations.push('Increase audit frequency and assign dedicated staff for audit completion.');
                recommendations.push('Implement automated reminders for pending audits.');
            } else if (gap.description.includes('Data quality')) {
                recommendations.push('Provide data entry training to improve accuracy and completeness of food logs.');
                recommendations.push('Implement data validation checks at the point of entry.');
            }
        } else if (gap.category === 'environmental') {
            recommendations.push('Increase outreach to kitchens to encourage more surplus food redistribution.');
            recommendations.push('Identify barriers preventing kitchens from logging surplus food and address them.');
        } else if (gap.category === 'social') {
            recommendations.push('Expand NGO partnerships to increase meal redistribution capacity.');
            recommendations.push('Improve matching algorithms to connect surplus food with NGOs more efficiently.');
        }
    }
    
    // Remove duplicates
    return [...new Set(recommendations)];
}

module.exports = {
    calculateEnvironmentalMetrics,
    calculateSocialMetrics,
    calculateGovernanceMetrics,
    generateESGReport,
    checkCompliance,
    getComplianceTrends,
    getComplianceRecommendations,
    generateComplianceAlert
};
