const mongoose = require('mongoose');

const menuItemSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    unit: {
        type: String,
        enum: ['kg', 'liters', 'plates', 'servings', 'pieces'],
        default: 'kg',
    },
    foodType: {
        type: String,
        enum: ['cooked_veg', 'cooked_nonveg', 'raw_veg', 'raw_nonveg', 'dairy', 'bakery', 'fruits', 'beverages', 'other'],
        default: 'cooked_veg',
    },
    costPerUnit: {
        type: Number,
        default: 0,
    },
    defaultQuantity: {
        type: Number,
        default: 0,
    },
    storageCondition: {
        type: String,
        enum: ['refrigerated', 'room_temperature', 'frozen', 'hot_held'],
        default: 'room_temperature',
    },
});

const menuTemplateSchema = new mongoose.Schema({
    kitchenId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    name: {
        type: String,
        required: true,
        trim: true,
    },
    items: [menuItemSchema],
    isDefault: {
        type: Boolean,
        default: false,
    },
}, {
    timestamps: true,
});

// Ensure only one default template per kitchen
menuTemplateSchema.pre('save', async function (next) {
    if (this.isDefault) {
        await this.constructor.updateMany(
            { kitchenId: this.kitchenId, _id: { $ne: this._id } },
            { isDefault: false }
        );
    }
    next();
});

module.exports = mongoose.model('MenuTemplate', menuTemplateSchema);
