/**
 * Compliance Target Model
 * Implements Requirement 7.5: Allow Government_User to set custom compliance targets per region
 * 
 * Stores custom compliance targets set by government users for different regions and periods
 */

const mongoose = require('mongoose');

const complianceTargetSchema = new mongoose.Schema({
    region: {
        type: String,
        required: true,
        index: true,
    },
    targetRate: {
        type: Number,
        required: true,
        min: 0,
        max: 100,
    },
    period: {
        type: String,
        enum: ['monthly', 'quarterly', 'annual'],
        required: true,
    },
    setBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    effectiveFrom: {
        type: Date,
        default: Date.now,
    },
    notes: {
        type: String,
        maxlength: 500,
    },
}, {
    timestamps: true,
});

// Compound index for efficient querying by region and period
complianceTargetSchema.index({ region: 1, period: 1 });

// Index for finding active targets
complianceTargetSchema.index({ effectiveFrom: -1 });

module.exports = mongoose.model('ComplianceTarget', complianceTargetSchema);
