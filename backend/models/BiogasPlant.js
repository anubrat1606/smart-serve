const mongoose = require('mongoose');

const biogasPlantSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Plant name is required'],
        trim: true,
    },
    organization: {
        type: String,
        trim: true,
    },
    address: {
        street: String,
        city: String,
        state: String,
        pincode: String,
    },
    location: {
        type: {
            type: String,
            enum: ['Point'],
            default: 'Point',
        },
        coordinates: {
            type: [Number], // [longitude, latitude]
            default: [0, 0],
        },
    },
    phone: {
        type: String,
        trim: true,
    },
    email: {
        type: String,
        trim: true,
    },
    capacityKgPerDay: {
        type: Number,
        default: 500,
    },
    currentLoadKg: {
        type: Number,
        default: 0,
    },
    isActive: {
        type: Boolean,
        default: true,
    },
    acceptedWasteTypes: {
        type: [String],
        default: ['cooked_veg', 'cooked_nonveg', 'raw_veg', 'raw_nonveg', 'dairy', 'bakery', 'fruits', 'beverages', 'other'],
    },
    operatingHours: {
        open: { type: String, default: '06:00' },
        close: { type: String, default: '22:00' },
    },
    totalWasteProcessedKg: {
        type: Number,
        default: 0,
    },
    totalBiogasProducedLiters: {
        type: Number,
        default: 0,
    },
}, {
    timestamps: true,
});

biogasPlantSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('BiogasPlant', biogasPlantSchema);
