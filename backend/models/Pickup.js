const mongoose = require('mongoose');

const pickupSchema = new mongoose.Schema({
    surplusId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SurplusListing',
        required: true,
    },
    ngoId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    kitchenId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    volunteerName: {
        type: String,
        default: '',
    },
    volunteerPhone: {
        type: String,
        default: '',
    },
    status: {
        type: String,
        enum: ['accepted', 'on_the_way', 'collected', 'delivered'],
        default: 'accepted',
    },
    photoProofUrl: {
        type: String,
        default: null,
    },
    deliveredAt: {
        type: Date,
        default: null,
    },
    notes: String,
}, {
    timestamps: true,
});

module.exports = mongoose.model('Pickup', pickupSchema);
