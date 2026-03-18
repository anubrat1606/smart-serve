const mongoose = require('mongoose');

const breakdownSchema = new mongoose.Schema({
    category: String,
    value: Number,
    unit: String,
}, { _id: false });

const ngoBreakdownSchema = new mongoose.Schema({
    ngoId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
    mealsProvided: Number,
    region: String,
}, { _id: false });

const complianceGapSchema = new mongoose.Schema({
    category: String,
    description: String,
    severity: {
        type: String,
        enum: ['low', 'medium', 'high'],
    },
}, { _id: false });

const complianceTrendSchema = new mongoose.Schema({
    period: String,
    complianceRate: Number,
    timestamp: Date,
}, { _id: false });

const aiPredictionSchema = new mongoose.Schema({
    metric: String,
    predictedValue: Number,
    confidence: Number,
    timeframe: String,
}, { _id: false });

const esgReportSchema = new mongoose.Schema({
    reportId: {
        type: String,
        required: true,
    },
    period: {
        type: String,
        enum: ['monthly', 'quarterly', 'annual'],
        required: true,
    },
    startDate: {
        type: Date,
        required: true,
    },
    endDate: {
        type: Date,
        required: true,
    },
    generatedAt: {
        type: Date,
        default: Date.now,
    },
    generatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    language: {
        type: String,
        enum: ['en', 'es', 'fr'],
        default: 'en',
    },
    filters: {
        region: String,
        institutionType: String,
        kitchenIds: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
        }],
    },
    metrics: {
        environmental: {
            totalWasteReduced: Number,
            carbonEmissionsAvoided: Number,
            biogasEnergyGenerated: Number,
            waterSaved: Number,
            breakdown: [breakdownSchema],
        },
        social: {
            mealsRedistributed: Number,
            peopleServed: Number,
            ngoPartnerships: Number,
            communitiesReached: Number,
            breakdown: [ngoBreakdownSchema],
        },
        governance: {
            complianceRate: Number,
            auditCompletion: Number,
            dataQualityScore: Number,
            averageResponseTime: Number,
            issuesResolved: Number,
        },
    },
    compliance: {
        status: {
            type: String,
            enum: ['compliant', 'warning', 'non_compliant'],
            default: 'compliant',
        },
        threshold: {
            type: Number,
            default: 85,
        },
        gaps: [complianceGapSchema],
        trends: [complianceTrendSchema],
    },
    aiInsights: {
        recommendations: [String],
        predictions: [aiPredictionSchema],
        generatedAt: Date,
    },
    checksum: {
        type: String,
        required: true,
    },
    downloadUrl: String,
    expiresAt: Date,
    status: {
        type: String,
        enum: ['generating', 'completed', 'failed'],
        default: 'generating',
    },
}, {
    timestamps: true,
});

// Indexes
esgReportSchema.index({ reportId: 1 }, { unique: true });
esgReportSchema.index({ generatedAt: -1 });
esgReportSchema.index({ 'filters.region': 1, period: 1 });
esgReportSchema.index({ status: 1 });
esgReportSchema.index({ 'compliance.status': 1 });

module.exports = mongoose.model('ESGReport', esgReportSchema);
