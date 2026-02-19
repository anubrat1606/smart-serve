const express = require('express');
const FoodLog = require('../models/FoodLog');
const SurplusListing = require('../models/SurplusListing');
const Pickup = require('../models/Pickup');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const { calculatePlatformImpact } = require('../services/carbonCalculator');

const router = express.Router();

router.use(protect);

// @route   GET /api/analytics/kitchen/:id
// @desc    Kitchen-specific analytics (used by admin too)
router.get('/kitchen/:id', async (req, res) => {
    try {
        const kitchenId = req.params.id;
        const days = parseInt(req.query.days) || 30;
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);

        const logs = await FoodLog.find({ kitchenId, date: { $gte: startDate } }).sort({ date: 1 });

        const totalCooked = logs.reduce((s, l) => s + l.totalCooked, 0);
        const totalLeftover = logs.reduce((s, l) => s + l.totalLeftover, 0);

        res.json({
            success: true,
            data: {
                totalLogs: logs.length,
                totalCooked,
                totalLeftover,
                avgWastePercent: totalCooked > 0 ? Math.round((totalLeftover / totalCooked) * 100 * 10) / 10 : 0,
                totalCostLoss: Math.round(logs.reduce((s, l) => s + l.costLoss, 0)),
                dailyTrend: logs.map(l => ({
                    date: l.date,
                    wastePercent: l.wastePercent,
                    costLoss: l.costLoss,
                })),
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/analytics/impact
// @desc    Platform-wide impact metrics
router.get('/impact', async (req, res) => {
    try {
        const totalKitchens = await User.countDocuments({ role: 'kitchen' });
        const totalNGOs = await User.countDocuments({ role: 'ngo' });
        const totalSurplus = await SurplusListing.countDocuments();
        const totalDelivered = await Pickup.countDocuments({ status: 'delivered' });

        // Total quantity saved
        const quantityAgg = await SurplusListing.aggregate([
            { $match: { status: 'delivered' } },
            { $group: { _id: null, totalKg: { $sum: '$totalQuantity' } } },
        ]);
        const totalKgSaved = quantityAgg[0]?.totalKg || 0;

        // CO2 saved estimate: ~2.5 kg CO2 per kg food saved
        const co2Saved = Math.round(totalKgSaved * 2.5);

        // Meals estimate: ~3 meals per kg
        const estimatedMeals = Math.round(totalKgSaved * 3);

        // Monthly trend
        const monthlyTrend = await Pickup.aggregate([
            { $match: { status: 'delivered', deliveredAt: { $ne: null } } },
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m', date: '$deliveredAt' } },
                    count: { $sum: 1 },
                }
            },
            { $sort: { _id: 1 } },
            { $limit: 12 },
        ]);

        res.json({
            success: true,
            data: {
                totalKitchens,
                totalNGOs,
                totalSurplus,
                totalDelivered,
                totalKgSaved,
                co2SavedKg: co2Saved,
                estimatedMeals,
                monthlyTrend,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/analytics/carbon
// @desc    Carbon footprint impact stats
router.get('/carbon', async (req, res) => {
    try {
        const impact = await calculatePlatformImpact(Pickup, SurplusListing);
        res.json({ success: true, data: impact });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
