const mongoose = require('mongoose');

const achievementSchema = new mongoose.Schema({
    date: {
        type: Date,
        required: true,
    },
    milestone: {
        type: String,
        required: true,
    },
    badge: {
        type: String,
    },
}, { _id: false });

const wasteGoalSchema = new mongoose.Schema({
    kitchenId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    targetPercentage: {
        type: Number,
        required: true,
    },
    period: {
        type: String,
        enum: ['monthly', 'quarterly'],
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
    currentProgress: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
    },
    status: {
        type: String,
        enum: ['active', 'achieved', 'failed', 'expired'],
        default: 'active',
    },
    baselineWaste: {
        type: Number,
        required: true,
    },
    currentWaste: {
        type: Number,
        default: 0,
    },
    achievements: [achievementSchema],
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
}, {
    timestamps: true,
});

// Indexes
wasteGoalSchema.index({ kitchenId: 1, status: 1 });
wasteGoalSchema.index({ endDate: 1 });
wasteGoalSchema.index({ status: 1, endDate: -1 });

module.exports = mongoose.model('WasteGoal', wasteGoalSchema);
