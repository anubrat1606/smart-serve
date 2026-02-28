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

const esgReportSchema = new mongoose.Schema({
    reportId: {
        type: String,
        required: true,
        unique: true,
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

module.exports = mongoose.model('ESGReport', esgReportSchema);
