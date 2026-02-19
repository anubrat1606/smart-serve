const express = require('express');
const User = require('../models/User');
const SurplusListing = require('../models/SurplusListing');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// @route   GET /api/export/foodlogs/csv
const FoodLog = require('../models/FoodLog');
router.get('/foodlogs/csv', async (req, res) => {
    try {
        const logs = await FoodLog.find({ kitchenId: req.user._id }).sort({ date: -1 }).lean();
        const header = 'Date,Total Cooked (kg),Total Leftover (kg),Waste %,Cost Loss (₹),Items\n';
        const rows = logs.map(l => {
            const items = l.items.map(i => `${i.name}:${i.cooked}/${i.leftover}`).join('; ');
            return `${new Date(l.date).toLocaleDateString()},${l.totalCooked},${l.totalLeftover},${l.wastePercent},${l.costLoss},"${items}"`;
        }).join('\n');
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=food_logs.csv');
        res.send(header + rows);
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/export/surplus/csv
router.get('/surplus/csv', async (req, res) => {
    try {
        const filter = req.user.role === 'admin' ? {} : { kitchenId: req.user._id };
        const listings = await SurplusListing.find(filter).populate('kitchenId', 'name organization').sort({ createdAt: -1 }).lean();
        const header = 'Date,Kitchen,Status,Safety,Total Qty (kg),Food Items\n';
        const rows = listings.map(l => {
            const items = l.foodItems.map(i => `${i.name}(${i.quantity}kg)`).join('; ');
            return `${new Date(l.createdAt).toLocaleDateString()},${l.kitchenId?.organization || 'N/A'},${l.status},${l.safetyClassification?.status || 'N/A'},${l.totalQuantity},"${items}"`;
        }).join('\n');
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=surplus_listings.csv');
        res.send(header + rows);
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/export/pickups/csv
const Pickup = require('../models/Pickup');
router.get('/pickups/csv', async (req, res) => {
    try {
        const filter = req.user.role === 'ngo' ? { ngoId: req.user._id } : {};
        const pickups = await Pickup.find(filter)
            .populate('kitchenId', 'name organization')
            .populate('ngoId', 'name organization')
            .populate('surplusId', 'totalQuantity')
            .sort({ createdAt: -1 }).lean();
        const header = 'Date,Kitchen,NGO,Status,Quantity (kg),Volunteer\n';
        const rows = pickups.map(p => {
            return `${new Date(p.createdAt).toLocaleDateString()},${p.kitchenId?.organization || 'N/A'},${p.ngoId?.organization || 'N/A'},${p.status},${p.surplusId?.totalQuantity || 0},${p.volunteerName || 'N/A'}`;
        }).join('\n');
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=pickups.csv');
        res.send(header + rows);
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/export/map-data
// @desc    Get all users with locations for map view
router.get('/map-data', async (req, res) => {
    try {
        const users = await User.find(
            { role: { $in: ['kitchen', 'ngo'] }, 'location.coordinates': { $ne: [0, 0] } },
            'name organization role location address'
        ).lean();
        res.json({ success: true, data: users });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
