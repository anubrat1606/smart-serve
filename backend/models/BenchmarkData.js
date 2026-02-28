const mongoose = require('mongoose');

const benchmarkDataSchema = new mongoose.Schema({
    institutionType: {
        type: String,
        required: true,
    },
    metric: {
        type: String,
        required: true,
    },
    period: {
        type: String,
        enum: ['monthly', 'quarterly', 'annual'],
        required: true,
    },
    statistics: {
        mean: {
            type: Number,
            required: true,
        },
        median: {
            type: Number,
            required: true,
        },
        stdDev: {
            type: Number,
            required: true,
        },
        percentiles: {
            p25: Number,
            p50: Number,
            p75: Number,
            p90: Number,
        },
        sampleSize: {
            type: Number,
            required: true,
        },
    },
    region: {
        type: String,
        default: 'global',
    },
    dataSource: {
        type: String,
        required: true,
    },
    validFrom: {
        type: Date,
        required: true,
        default: Date.now,
    },
    validUntil: {
        type: Date,
        default: null,
    },
}, {
    timestamps: true,
});

// Indexes
benchmarkDataSchema.index({ institutionType: 1, metric: 1, validFrom: -1 });
benchmarkDataSchema.index({ period: 1, region: 1 });

module.exports = mongoose.model('BenchmarkData', benchmarkDataSchema);
