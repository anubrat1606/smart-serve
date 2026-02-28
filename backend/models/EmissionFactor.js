const mongoose = require('mongoose');

const emissionFactorSchema = new mongoose.Schema({
    foodType: {
        type: String,
        required: true,
    },
    factor: {
        type: Number,
        required: true,
    },
    unit: {
        type: String,
        default: 'kg_co2e_per_kg',
    },
    source: {
        type: String,
        required: true,
    },
    region: {
        type: String,
        default: 'global',
    },
    methodology: {
        type: String,
    },
    confidence: {
        type: String,
        enum: ['high', 'medium', 'low'],
        default: 'medium',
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
    isDefault: {
        type: Boolean,
        default: false,
    },
    metadata: {
        studyUrl: String,
        lastReviewed: Date,
        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
        },
    },
}, {
    timestamps: true,
});

// Indexes
emissionFactorSchema.index({ foodType: 1, validFrom: -1 });
emissionFactorSchema.index({ isDefault: 1 });
emissionFactorSchema.index({ region: 1, foodType: 1 });

module.exports = mongoose.model('EmissionFactor', emissionFactorSchema);
