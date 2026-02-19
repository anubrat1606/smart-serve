const mongoose = require('mongoose');

const foodItemSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    quantityCooked: {
        type: Number,
        required: true,
        min: 0,
    },
    quantityLeftover: {
        type: Number,
        required: true,
        min: 0,
    },
    unit: {
        type: String,
        enum: ['kg', 'liters', 'plates', 'servings', 'pieces'],
        default: 'kg',
    },
    costPerUnit: {
        type: Number,
        default: 0,
    },
});

const foodLogSchema = new mongoose.Schema({
    kitchenId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    date: {
        type: Date,
        required: true,
        default: Date.now,
    },
    mealType: {
        type: String,
        enum: ['breakfast', 'lunch', 'dinner', 'snack'],
        required: true,
    },
    items: [foodItemSchema],
    totalCooked: {
        type: Number,
        default: 0,
    },
    totalLeftover: {
        type: Number,
        default: 0,
    },
    wastePercent: {
        type: Number,
        default: 0,
    },
    costLoss: {
        type: Number,
        default: 0,
    },
    notes: String,
}, {
    timestamps: true,
});

// Calculate totals before saving
foodLogSchema.pre('save', function (next) {
    if (this.items && this.items.length > 0) {
        this.totalCooked = this.items.reduce((sum, item) => sum + item.quantityCooked, 0);
        this.totalLeftover = this.items.reduce((sum, item) => sum + item.quantityLeftover, 0);
        this.wastePercent = this.totalCooked > 0
            ? Math.round((this.totalLeftover / this.totalCooked) * 100 * 100) / 100
            : 0;
        this.costLoss = this.items.reduce((sum, item) => {
            return sum + (item.quantityLeftover * item.costPerUnit);
        }, 0);
    }
    next();
});

module.exports = mongoose.model('FoodLog', foodLogSchema);
