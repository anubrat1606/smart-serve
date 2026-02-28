const mongoose = require('mongoose');

const foodItemSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Food item name is required'],
        trim: true,
        validate: {
            validator: function(v) {
                return v && v.trim().length > 0;
            },
            message: 'Food type must be a non-empty string'
        }
    },
    quantityCooked: {
        type: Number,
        required: [true, 'Quantity produced is required'],
        validate: {
            validator: function(v) {
                return v > 0;
            },
            message: 'Quantity produced must be a positive number'
        }
    },
    quantityLeftover: {
        type: Number,
        required: [true, 'Quantity leftover is required'],
        validate: [
            {
                validator: function(v) {
                    return v >= 0;
                },
                message: 'Quantity leftover must be non-negative'
            },
            {
                validator: function(v) {
                    return v <= this.quantityCooked;
                },
                message: 'Quantity leftover cannot exceed quantity produced'
            }
        ]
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
        required: [true, 'Timestamp is required'],
        default: Date.now,
        validate: {
            validator: function(v) {
                return v instanceof Date && !isNaN(v) && v <= new Date();
            },
            message: 'Timestamp must be a valid date and cannot be in the future'
        }
    },
    mealType: {
        type: String,
        enum: {
            values: ['breakfast', 'lunch', 'dinner', 'snack'],
            message: 'Meal period must be one of: breakfast, lunch, dinner, snack'
        },
        required: [true, 'Meal period is required'],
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
    // Analytics and ESG fields
    wastePercentage: {
        type: Number,
        default: 0,
    },
    carbonImpact: {
        type: Number,
        default: 0,
    },
    emissionFactor: {
        type: Number,
        default: 2.53, // Default FAO/UNEP factor
    },
    flaggedForReview: {
        type: Boolean,
        default: false,
    },
    anomalyDetected: {
        type: Boolean,
        default: false,
    },
    anomalySeverity: {
        type: String,
        enum: ['low', 'medium', 'high', null],
        default: null,
    },
    mealPeriod: {
        type: String,
        enum: ['breakfast', 'lunch', 'dinner', null],
        default: null,
    },
    specialEvent: {
        type: String,
        default: null,
    },
    predictedQuantity: {
        type: Number,
        default: null,
    },
    predictionAccuracy: {
        type: Number,
        default: null,
    },
}, {
    timestamps: true,
});

// Sync mealType to mealPeriod for analytics compatibility
foodLogSchema.pre('save', function (next) {
    // Sync mealType to mealPeriod (excluding 'snack' which is not in mealPeriod enum)
    if (this.mealType && ['breakfast', 'lunch', 'dinner'].includes(this.mealType)) {
        this.mealPeriod = this.mealType;
    }
    next();
});

// Calculate totals before saving
foodLogSchema.pre('save', async function (next) {
    if (this.items && this.items.length > 0) {
        this.totalCooked = this.items.reduce((sum, item) => sum + item.quantityCooked, 0);
        this.totalLeftover = this.items.reduce((sum, item) => sum + item.quantityLeftover, 0);
        this.wastePercent = this.totalCooked > 0
            ? Math.round((this.totalLeftover / this.totalCooked) * 100 * 100) / 100
            : 0;
        this.costLoss = this.items.reduce((sum, item) => {
            return sum + (item.quantityLeftover * item.costPerUnit);
        }, 0);
        
        // Calculate wastePercentage for analytics (Requirements 2.1, 2.2)
        // wastePercentage = (leftover / produced) × 100
        this.wastePercentage = this.totalCooked > 0
            ? (this.totalLeftover / this.totalCooked) * 100
            : 0;
        
        // Flag entries where wastePercentage > 30% (Requirement 2.3)
        this.flaggedForReview = this.wastePercentage > 30;
        
        // Auto-calculate carbon impact (Requirements 5.1, 5.2)
        // Only calculate if this is a new document or carbonImpact hasn't been set
        if (this.isNew || !this.carbonImpact) {
            try {
                const { CarbonCalculator } = require('../services/carbonCalculator');
                const calculator = new CarbonCalculator();
                const impact = await calculator.calculateFoodLogImpact(this);
                this.carbonImpact = impact.carbonImpact;
                this.emissionFactor = impact.emissionFactor;
            } catch (error) {
                console.error('Error calculating carbon impact:', error);
                // Use default factor if calculation fails
                this.emissionFactor = 2.53;
                this.carbonImpact = this.totalLeftover * 2.53;
            }
        }
    }
    next();
});

module.exports = mongoose.model('FoodLog', foodLogSchema);
