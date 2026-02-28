const mongoose = require('mongoose');

const demandPatternSchema = new mongoose.Schema({
    kitchenId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    pattern: {
        type: String,
        required: true,
    },
    dayOfWeek: {
        type: Number,
        required: true,
        min: 0,
        max: 6, // 0-6 (Sunday-Saturday)
    },
    mealPeriod: {
        type: String,
        enum: ['breakfast', 'lunch', 'dinner'],
        required: true,
    },
    foodType: {
        type: String,
        required: true,
    },
    averageQuantity: {
        type: Number,
        required: true,
    },
    confidence: {
        type: Number,
        required: true,
        min: 0,
        max: 1,
    },
    occurrences: {
        type: Number,
        required: true,
        default: 0,
    },
    lastDetected: {
        type: Date,
        required: true,
        default: Date.now,
    },
    metadata: {
        seasonality: {
            type: String,
            enum: ['none', 'weekly', 'monthly', 'yearly'],
            default: 'none',
        },
        trend: {
            type: String,
            enum: ['increasing', 'stable', 'decreasing'],
            default: 'stable',
        },
        variance: {
            type: Number,
            default: 0,
        },
    },
}, {
    timestamps: true,
});

// Indexes
demandPatternSchema.index({ kitchenId: 1, dayOfWeek: 1, mealPeriod: 1 });
demandPatternSchema.index({ confidence: -1 });
demandPatternSchema.index({ lastDetected: -1 });

module.exports = mongoose.model('DemandPattern', demandPatternSchema);
