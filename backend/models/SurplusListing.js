const mongoose = require('mongoose');

const surplusFoodItemSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    quantity: {
        type: Number,
        required: true,
        min: 0,
    },
    unit: {
        type: String,
        enum: ['kg', 'liters', 'plates', 'servings', 'pieces'],
        default: 'kg',
    },
    foodType: {
        type: String,
        enum: ['cooked_veg', 'cooked_nonveg', 'raw_veg', 'raw_nonveg', 'dairy', 'bakery', 'fruits', 'beverages', 'other'],
        required: true,
    },
    timePrepared: {
        type: Date,
        required: true,
    },
    storageCondition: {
        type: String,
        enum: ['refrigerated', 'room_temperature', 'frozen', 'hot_held'],
        required: true,
    },
});

const surplusListingSchema = new mongoose.Schema({
    kitchenId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    foodItems: [surplusFoodItemSchema],
    safetyStatus: {
        type: String,
        enum: ['safe', 'urgent', 'unsafe', 'spoiled'],
        default: 'safe',
    },
    classificationDetails: {
        label: String,
        reason: String,
        destination: String, // 'human_ngo', 'urgent_same_day', 'animal_shelter', 'compost'
        hoursElapsed: Number,
    },
    totalQuantity: {
        type: Number,
        default: 0,
    },
    matchedNgoId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
    },
    matchedNgoDistance: {
        type: Number, // in km
        default: null,
    },
    status: {
        type: String,
        enum: ['listed', 'matched', 'pickup_confirmed', 'on_the_way', 'collected', 'delivered', 'expired', 'composted', 'biogas_redirected'],
        default: 'listed',
    },
    biogasPlantId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'BiogasPlant',
        default: null,
    },
    biogasRedirectReason: {
        type: String,
        default: null,
    },
    biogasRedirectedAt: {
        type: Date,
        default: null,
    },
    photoProofUrl: {
        type: String,
        default: null,
    },
    expiresAt: {
        type: Date,
    },
    notes: String,
}, {
    timestamps: true,
});

// Calculate total quantity + expiry before saving
surplusListingSchema.pre('save', function (next) {
    if (this.foodItems && this.foodItems.length > 0) {
        this.totalQuantity = this.foodItems.reduce((sum, item) => sum + item.quantity, 0);
    }
    next();
});

module.exports = mongoose.model('SurplusListing', surplusListingSchema);
