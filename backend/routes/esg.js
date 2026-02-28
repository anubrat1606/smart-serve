/**
 * ESG API Routes
 * Implements Requirements 7.1, 7.4, 8.1, 16.4 for AI Analytics & ESG Reporting
 * 
 * Provides endpoints for ESG dashboard metrics, report generation, and data quality monitoring
 */

const express = require('express');
const ESGReporter = require('../services/esgReporter');
const ESGReport = require('../models/ESGReport');
const { protect, authorize } = require('../middleware/auth');
const { cacheMiddleware } = require('../middleware/cache');

const router = express.Router();

// Apply authentication to all routes
router.use(protect);

// Initialize ESG Reporter service
const esgReporter = new ESGReporter();

// Cache TTL: 30 minutes (1800 seconds)
const CACHE_TTL = 1800;

/**
 * @route   GET /api/esg/dashboard
 * @desc    Get ESG dashboard metrics with filtering support
 * @access  Government User
 * @query   region - Optional region filter
 * @query   institutionType - Optional institution type filter
 * @query   startDate - Start date for metrics (ISO format)
 * @query   endDate - End date for metrics (ISO format)
 * 
 * Requirement 7.1: Display environmental metrics
 * Requirement 7.4: Dashboard loads within 2 seconds
 * 
 * Caching: 30 minutes TTL for performance optimization
 */
router.get('/dashboard', authorize('government', 'admin'), cacheMiddleware(CACHE_TTL), async (req, res) => {
    try {
        const { region, institutionType, startDate, endDate } = req.query;

        // Build filters object
        const filters = {};
        if (region) filters.region = region;
        if (institutionType) filters.institutionType = institutionType;
        if (startDate) filters.startDate = new Date(startDate);
        if (endDate) filters.endDate = new Date(endDate);

        // Get dashboard metrics
        const metrics = await esgReporter.getDashboardMetrics(filters);

        res.json({
            success: true,
            data: metrics
        });
    } catch (error) {
        console.error('Error fetching ESG dashboard metrics:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch ESG dashboard metrics',
            error: error.message
        });
    }
});

/**
 * @route   POST /api/esg/reports/generate
 * @desc    Generate ESG compliance report
 * @access  Government User
 * @body    period - Report period: 'monthly', 'quarterly', or 'annual'
 * @body    endDate - End date of reporting period (ISO format)
 * @body    filters - Optional filters (region, institutionType, kitchenIds)
 * @body    language - Report language: 'en', 'es', or 'fr' (default: 'en')
 * 
 * Requirement 8.1: Generate compliance reports
 */
router.post('/reports/generate', authorize('government', 'admin'), async (req, res) => {
    try {
        const { period, endDate, filters = {}, language = 'en' } = req.body;

        // Validate required fields
        if (!period) {
            return res.status(400).json({
                success: false,
                message: 'Period is required (monthly, quarterly, or annual)'
            });
        }

        if (!endDate) {
            return res.status(400).json({
                success: false,
                message: 'End date is required'
            });
        }

        // Validate period
        const validPeriods = ['monthly', 'quarterly', 'annual'];
        if (!validPeriods.includes(period)) {
            return res.status(400).json({
                success: false,
                message: `Invalid period. Must be one of: ${validPeriods.join(', ')}`
            });
        }

        // Validate language
        const validLanguages = ['en', 'es', 'fr'];
        if (language && !validLanguages.includes(language)) {
            return res.status(400).json({
                success: false,
                message: `Invalid language. Must be one of: ${validLanguages.join(', ')}`
            });
        }

        // Generate report
        const report = await esgReporter.generateReport(
            period,
            new Date(endDate),
            filters,
            req.user._id,
            language
        );

        res.status(201).json({
            success: true,
            data: {
                reportId: report.reportId,
                status: report.status,
                generatedAt: report.generatedAt,
                estimatedCompletion: report.generatedAt // Report is generated synchronously
            }
        });
    } catch (error) {
        console.error('Error generating ESG report:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to generate ESG report',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/esg/reports/:reportId
 * @desc    Get report details by report ID
 * @access  Government User
 * @param   reportId - Unique report identifier
 * 
 * Requirement 8.1: Access generated reports
 * 
 * Caching: 30 minutes TTL for performance optimization
 */
router.get('/reports/:reportId', authorize('government', 'admin'), cacheMiddleware(CACHE_TTL), async (req, res) => {
    try {
        const { reportId } = req.params;

        // Find report by reportId
        const report = await ESGReport.findOne({ reportId });

        if (!report) {
            return res.status(404).json({
                success: false,
                message: 'Report not found'
            });
        }

        res.json({
            success: true,
            data: {
                reportId: report.reportId,
                period: report.period,
                startDate: report.startDate,
                endDate: report.endDate,
                metrics: report.metrics,
                generatedAt: report.generatedAt,
                checksum: report.checksum,
                downloadUrl: report.downloadUrl,
                status: report.status,
                language: report.language,
                filters: report.filters
            }
        });
    } catch (error) {
        console.error('Error fetching ESG report:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch ESG report',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/esg/reports/:reportId/export
 * @desc    Export report in specified format
 * @access  Government User
 * @param   reportId - Unique report identifier
 * @query   format - Export format: 'pdf', 'csv', or 'json' (default: 'pdf')
 * @query   language - Report language: 'en', 'es', or 'fr' (default: report's language)
 * 
 * Requirement 7.6: Provide data export in CSV and PDF formats
 * 
 * Caching: 30 minutes TTL for performance optimization
 */
router.get('/reports/:reportId/export', authorize('government', 'admin'), cacheMiddleware(CACHE_TTL), async (req, res) => {
    try {
        const { reportId } = req.params;
        const { format = 'pdf', language } = req.query;

        // Validate format
        const validFormats = ['pdf', 'csv', 'json'];
        if (!validFormats.includes(format)) {
            return res.status(400).json({
                success: false,
                message: `Invalid format. Must be one of: ${validFormats.join(', ')}`
            });
        }

        // Find report
        const report = await ESGReport.findOne({ reportId });

        if (!report) {
            return res.status(404).json({
                success: false,
                message: 'Report not found'
            });
        }

        // Handle different export formats
        switch (format) {
            case 'json':
                // Return report data as JSON
                res.json({
                    success: true,
                    data: {
                        reportId: report.reportId,
                        period: report.period,
                        startDate: report.startDate,
                        endDate: report.endDate,
                        metrics: report.metrics,
                        generatedAt: report.generatedAt,
                        checksum: report.checksum,
                        language: language || report.language,
                        filters: report.filters
                    }
                });
                break;

            case 'csv':
                // Generate CSV export
                const csvData = generateCSVExport(report);
                res.setHeader('Content-Type', 'text/csv');
                res.setHeader('Content-Disposition', `attachment; filename="esg-report-${reportId}.csv"`);
                res.send(csvData);
                break;

            case 'pdf':
                // For PDF, return download URL or generate PDF
                // In a full implementation, this would trigger PDF generation
                // For now, return a placeholder response
                if (report.downloadUrl) {
                    res.json({
                        success: true,
                        data: {
                            downloadUrl: report.downloadUrl,
                            expiresAt: report.expiresAt
                        }
                    });
                } else {
                    res.status(503).json({
                        success: false,
                        message: 'PDF generation not yet available. Please use JSON or CSV format.'
                    });
                }
                break;
        }
    } catch (error) {
        console.error('Error exporting ESG report:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to export ESG report',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/esg/data-quality
 * @desc    Get data quality metrics
 * @access  Government User, Admin
 * @query   kitchenId - Optional kitchen ID filter
 * @query   startDate - Start date for analysis (ISO format)
 * @query   endDate - End date for analysis (ISO format)
 * 
 * Requirement 16.4: Calculate data quality scores
 * 
 * Caching: 30 minutes TTL for performance optimization
 */
router.get('/data-quality', authorize('government', 'admin'), cacheMiddleware(CACHE_TTL), async (req, res) => {
    try {
        const { kitchenId, startDate, endDate } = req.query;

        // Build query for food logs
        const FoodLog = require('../models/FoodLog');
        const query = {};

        if (kitchenId) {
            query.kitchenId = kitchenId;
        }

        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) query.createdAt.$gte = new Date(startDate);
            if (endDate) query.createdAt.$lte = new Date(endDate);
        }

        // Get food logs
        const foodLogs = await FoodLog.find(query).lean();

        if (foodLogs.length === 0) {
            return res.json({
                success: true,
                data: {
                    score: 100,
                    completeness: 100,
                    timeliness: 100,
                    consistency: 100,
                    issues: [],
                    totalRecords: 0
                }
            });
        }

        // Calculate data quality metrics
        let completenessScore = 0;
        let timelinessScore = 0;
        let consistencyScore = 0;
        const issues = [];

        for (const log of foodLogs) {
            // Completeness: Check if all required fields are present
            const requiredFields = ['items', 'mealType', 'date', 'totalCooked', 'totalLeftover'];
            const presentFields = requiredFields.filter(field => {
                if (field === 'items') return log.items && log.items.length > 0;
                return log[field] !== null && log[field] !== undefined;
            });
            const completeness = (presentFields.length / requiredFields.length) * 100;
            completenessScore += completeness;

            if (completeness < 100) {
                const missingFields = requiredFields.filter(field => {
                    if (field === 'items') return !log.items || log.items.length === 0;
                    return log[field] === null || log[field] === undefined;
                });
                issues.push({
                    type: 'completeness',
                    logId: log._id,
                    message: `Missing fields: ${missingFields.join(', ')}`,
                    severity: 'medium'
                });
            }

            // Timeliness: Check if log was created on the same day as the meal
            const logDate = new Date(log.createdAt);
            const mealDate = new Date(log.date);
            const daysDiff = Math.abs((logDate - mealDate) / (1000 * 60 * 60 * 24));
            const timeliness = daysDiff <= 1 ? 100 : Math.max(0, 100 - (daysDiff * 10));
            timelinessScore += timeliness;

            if (daysDiff > 1) {
                issues.push({
                    type: 'timeliness',
                    logId: log._id,
                    message: `Log created ${Math.round(daysDiff)} days after meal date`,
                    severity: daysDiff > 7 ? 'high' : 'low'
                });
            }

            // Consistency: Check if data is logically consistent
            let consistencyChecks = 0;
            let passedChecks = 0;

            // Check 1: leftover <= cooked
            consistencyChecks++;
            if (log.totalLeftover <= log.totalCooked) {
                passedChecks++;
            } else {
                issues.push({
                    type: 'consistency',
                    logId: log._id,
                    message: 'Leftover quantity exceeds cooked quantity',
                    severity: 'high'
                });
            }

            // Check 2: waste percentage is calculated correctly
            consistencyChecks++;
            const expectedWaste = log.totalCooked > 0 
                ? (log.totalLeftover / log.totalCooked) * 100 
                : 0;
            if (Math.abs((log.wastePercentage || 0) - expectedWaste) < 0.1) {
                passedChecks++;
            } else {
                issues.push({
                    type: 'consistency',
                    logId: log._id,
                    message: 'Waste percentage calculation mismatch',
                    severity: 'medium'
                });
            }

            // Check 3: items sum matches totals
            if (log.items && log.items.length > 0) {
                consistencyChecks++;
                const itemsTotal = log.items.reduce((sum, item) => sum + (item.quantityCooked || 0), 0);
                if (Math.abs(itemsTotal - log.totalCooked) < 0.1) {
                    passedChecks++;
                } else {
                    issues.push({
                        type: 'consistency',
                        logId: log._id,
                        message: 'Items total does not match totalCooked',
                        severity: 'medium'
                    });
                }
            }

            const consistency = (passedChecks / consistencyChecks) * 100;
            consistencyScore += consistency;
        }

        // Calculate averages
        const avgCompleteness = completenessScore / foodLogs.length;
        const avgTimeliness = timelinessScore / foodLogs.length;
        const avgConsistency = consistencyScore / foodLogs.length;

        // Weighted score: 40% completeness, 30% timeliness, 30% consistency
        const overallScore = (avgCompleteness * 0.4) + (avgTimeliness * 0.3) + (avgConsistency * 0.3);

        res.json({
            success: true,
            data: {
                score: Math.round(overallScore * 100) / 100,
                completeness: Math.round(avgCompleteness * 100) / 100,
                timeliness: Math.round(avgTimeliness * 100) / 100,
                consistency: Math.round(avgConsistency * 100) / 100,
                issues: issues.slice(0, 50), // Limit to first 50 issues
                totalRecords: foodLogs.length,
                totalIssues: issues.length
            }
        });
    } catch (error) {
        console.error('Error calculating data quality:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to calculate data quality metrics',
            error: error.message
        });
    }
});

/**
 * Helper function to generate CSV export from report data
 * @param {Object} report - ESG Report document
 * @returns {string} CSV formatted data
 */
function generateCSVExport(report) {
    const lines = [];
    
    // Header
    lines.push('ESG Compliance Report');
    lines.push(`Report ID,${report.reportId}`);
    lines.push(`Period,${report.period}`);
    lines.push(`Start Date,${report.startDate.toISOString()}`);
    lines.push(`End Date,${report.endDate.toISOString()}`);
    lines.push(`Generated At,${report.generatedAt.toISOString()}`);
    lines.push(`Checksum,${report.checksum}`);
    lines.push('');

    // Environmental Metrics
    lines.push('Environmental Metrics');
    lines.push('Metric,Value,Unit');
    lines.push(`Total Waste Reduced,${report.metrics.environmental.totalWasteReduced},kg`);
    lines.push(`Carbon Emissions Avoided,${report.metrics.environmental.carbonEmissionsAvoided},kg CO2e`);
    lines.push(`Biogas Energy Generated,${report.metrics.environmental.biogasEnergyGenerated},kWh`);
    lines.push(`Water Saved,${report.metrics.environmental.waterSaved},liters`);
    lines.push('');

    // Social Metrics
    lines.push('Social Impact Metrics');
    lines.push('Metric,Value');
    lines.push(`Meals Redistributed,${report.metrics.social.mealsRedistributed}`);
    lines.push(`People Served,${report.metrics.social.peopleServed}`);
    lines.push(`NGO Partnerships,${report.metrics.social.ngoPartnerships}`);
    lines.push(`Communities Reached,${report.metrics.social.communitiesReached}`);
    lines.push('');

    // Governance Metrics
    lines.push('Governance Metrics');
    lines.push('Metric,Value,Unit');
    lines.push(`Compliance Rate,${report.metrics.governance.complianceRate},%`);
    lines.push(`Audit Completion,${report.metrics.governance.auditCompletion},%`);
    lines.push(`Data Quality Score,${report.metrics.governance.dataQualityScore},/100`);
    lines.push(`Average Response Time,${report.metrics.governance.averageResponseTime},hours`);
    lines.push(`Issues Resolved,${report.metrics.governance.issuesResolved}`);

    return lines.join('\n');
}

module.exports = router;
