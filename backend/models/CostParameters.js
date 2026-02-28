const mongoose = require('mongoose');

const costParametersSchema = new mongoose.Schema({
    institutionType: {
        type: String,
        required: true,
    },
    region: {
        type: String,
        required: true,
        default: 'global',
    },
    parameters: {
        costPerKg: {
            type: Number,
            required: true,
        },
        energyRate: {
            type: Number,
            required: true,
        },
        carbonCreditRate: {
            type: Number,
            required: true,
        },
        biogasYield: {
            type: Number,
            required: true,
        },
        currency: {
            type: String,
            default: 'USD',
        },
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
    updatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
}, {
    timestamps: true,
});

// Indexes
costParametersSchema.index({ institutionType: 1, region: 1, validFrom: -1 });

module.exports = mongoose.model('CostParameters', costParametersSchema);
