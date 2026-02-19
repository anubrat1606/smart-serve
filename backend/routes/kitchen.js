const express = require('express');
const FoodLog = require('../models/FoodLog');
const SurplusListing = require('../models/SurplusListing');
const { protect, authorize } = require('../middleware/auth');
const { classifySurplus } = require('../services/safetyClassifier');
const { matchSurplusToNGO } = require('../services/ngoMatcher');
const { generateSuggestions } = require('../services/smartSuggestions');

const router = express.Router();

// All kitchen routes require auth + kitchen role
router.use(protect, authorize('kitchen', 'admin'));

// ─── FOOD LOGS ────────────────────────────────────────────────

// @route   POST /api/kitchen/food-log
// @desc    Create a daily food log entry
router.post('/food-log', async (req, res) => {
    try {
        const { date, mealType, items, notes } = req.body;
        const log = await FoodLog.create({
            kitchenId: req.user._id,
            date: date || new Date(),
            mealType,
            items,
            notes,
        });
        res.status(201).json({ success: true, data: log });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/kitchen/food-logs
// @desc    Get food log history (paginated)
router.get('/food-logs', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        const logs = await FoodLog.find({ kitchenId: req.user._id })
            .sort({ date: -1 })
            .skip(skip)
            .limit(limit);

        const total = await FoodLog.countDocuments({ kitchenId: req.user._id });

        res.json({
            success: true,
            data: logs,
            pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// ─── SURPLUS LISTINGS ─────────────────────────────────────────

// @route   POST /api/kitchen/surplus
// @desc    List surplus food — auto-classifies safety
router.post('/surplus', async (req, res) => {
    try {
        const { foodItems, notes } = req.body;

        // Run safety classification
        const classification = classifySurplus(foodItems);

        // Create listing
        const listing = await SurplusListing.create({
            kitchenId: req.user._id,
            foodItems,
            safetyStatus: classification.status,
            classificationDetails: {
                label: classification.label,
                reason: classification.reason,
                destination: classification.destination,
                hoursElapsed: classification.hoursElapsed,
            },
            notes,
        });

        // Auto-match to nearest NGO if safe or urgent
        let matchedNgo = null;
        if (['safe', 'urgent'].includes(classification.status) && req.user.location) {
            matchedNgo = await matchSurplusToNGO(req.user.location, listing.totalQuantity);
            if (matchedNgo) {
                listing.matchedNgoId = matchedNgo._id;
                listing.matchedNgoDistance = matchedNgo.distance;
                listing.status = 'matched';
                await listing.save();
            }
        }

        res.status(201).json({
            success: true,
            data: listing,
            classification,
            matchedNgo: matchedNgo ? {
                name: matchedNgo.name,
                organization: matchedNgo.organization,
                distance: matchedNgo.distance,
            } : null,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/kitchen/surplus
// @desc    Get own surplus listings
router.get('/surplus', async (req, res) => {
    try {
        const status = req.query.status;
        const query = { kitchenId: req.user._id };
        if (status) query.status = status;

        const listings = await SurplusListing.find(query)
            .populate('matchedNgoId', 'name organization phone')
            .sort({ createdAt: -1 });

        res.json({ success: true, data: listings });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   PATCH /api/kitchen/surplus/:id/confirm
// @desc    Confirm NGO match
router.patch('/surplus/:id/confirm', async (req, res) => {
    try {
        const listing = await SurplusListing.findOne({ _id: req.params.id, kitchenId: req.user._id });
        if (!listing) {
            return res.status(404).json({ success: false, message: 'Listing not found' });
        }

        listing.status = 'pickup_confirmed';
        await listing.save();

        res.json({ success: true, data: listing });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// ─── ANALYTICS ────────────────────────────────────────────────

// @route   GET /api/kitchen/analytics
// @desc    Get kitchen waste analytics and smart suggestions
router.get('/analytics', async (req, res) => {
    try {
        const days = parseInt(req.query.days) || 30;
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);

        // Get food logs for period
        const logs = await FoodLog.find({
            kitchenId: req.user._id,
            date: { $gte: startDate },
        }).sort({ date: 1 });

        // Daily waste trend
        const dailyTrend = logs.map(log => ({
            date: log.date,
            mealType: log.mealType,
            wastePercent: log.wastePercent,
            costLoss: log.costLoss,
            totalCooked: log.totalCooked,
            totalLeftover: log.totalLeftover,
        }));

        // Overall stats
        const totalCooked = logs.reduce((s, l) => s + l.totalCooked, 0);
        const totalLeftover = logs.reduce((s, l) => s + l.totalLeftover, 0);
        const avgWaste = totalCooked > 0 ? Math.round((totalLeftover / totalCooked) * 100 * 10) / 10 : 0;
        const totalCostLoss = Math.round(logs.reduce((s, l) => s + l.costLoss, 0));

        // Surplus stats
        const surplusStats = await SurplusListing.aggregate([
            { $match: { kitchenId: req.user._id } },
            {
                $group: {
                    _id: '$safetyStatus',
                    count: { $sum: 1 },
                    totalQuantity: { $sum: '$totalQuantity' },
                }
            },
        ]);

        // Smart suggestions
        const suggestions = await generateSuggestions(req.user._id, days);

        res.json({
            success: true,
            data: {
                period: { days, from: startDate, to: new Date() },
                overview: { totalLogs: logs.length, totalCooked, totalLeftover, avgWaste, totalCostLoss },
                dailyTrend,
                surplusStats,
                suggestions,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
