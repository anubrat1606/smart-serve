const express = require('express');
const FoodLog = require('../models/FoodLog');
const SurplusListing = require('../models/SurplusListing');
const MenuTemplate = require('../models/MenuTemplate');
const { protect, authorize } = require('../middleware/auth');
const { classifySurplus } = require('../services/safetyClassifier');
const { matchSurplusToNGO } = require('../services/ngoMatcher');
const { findNearbyNGOs } = require('../services/ngoMatcher');
const { generateSuggestions } = require('../services/smartSuggestions');

const router = express.Router();

// All kitchen routes require auth + kitchen role
router.use(protect, authorize('kitchen', 'admin'));

// ─── MENU TEMPLATES ───────────────────────────────────────────

// @route   POST /api/kitchen/menu-template
// @desc    Create a new menu template
router.post('/menu-template', async (req, res) => {
    try {
        const { name, items, isDefault } = req.body;
        const template = await MenuTemplate.create({
            kitchenId: req.user._id,
            name,
            items,
            isDefault: isDefault || false,
        });
        res.status(201).json({ success: true, data: template });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/kitchen/menu-templates
// @desc    Get all menu templates for this kitchen
router.get('/menu-templates', async (req, res) => {
    try {
        const templates = await MenuTemplate.find({ kitchenId: req.user._id }).sort({ isDefault: -1, updatedAt: -1 });
        res.json({ success: true, data: templates });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   PUT /api/kitchen/menu-template/:id
// @desc    Update a menu template
router.put('/menu-template/:id', async (req, res) => {
    try {
        const template = await MenuTemplate.findOneAndUpdate(
            { _id: req.params.id, kitchenId: req.user._id },
            req.body,
            { new: true, runValidators: true }
        );
        if (!template) return res.status(404).json({ success: false, message: 'Template not found' });
        res.json({ success: true, data: template });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   DELETE /api/kitchen/menu-template/:id
// @desc    Delete a menu template
router.delete('/menu-template/:id', async (req, res) => {
    try {
        const template = await MenuTemplate.findOneAndDelete({ _id: req.params.id, kitchenId: req.user._id });
        if (!template) return res.status(404).json({ success: false, message: 'Template not found' });
        res.json({ success: true, message: 'Template deleted' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// ─── FOOD LOGS ────────────────────────────────────────────────

// @route   POST /api/kitchen/food-log
// @desc    Create a daily food log + auto-create surplus from leftovers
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

        // Auto-create surplus from items with leftover > 0
        const leftoverItems = items.filter(i => (parseFloat(i.quantityLeftover) || 0) > 0);
        let surplusResult = null;
        let suggestedNGOs = [];

        if (leftoverItems.length > 0) {
            const surplusFoodItems = leftoverItems.map(i => ({
                name: i.name,
                quantity: parseFloat(i.quantityLeftover) || 0,
                unit: i.unit || 'kg',
                foodType: i.foodType || 'cooked_veg',
                timePrepared: new Date(date || Date.now()),
                storageCondition: i.storageCondition || 'room_temperature',
            }));

            // Run ML safety classification
            const classification = classifySurplus(surplusFoodItems);

            const listing = await SurplusListing.create({
                kitchenId: req.user._id,
                foodItems: surplusFoodItems,
                safetyStatus: classification.status,
                classificationDetails: {
                    label: classification.label,
                    reason: classification.reason,
                    destination: classification.destination,
                    hoursElapsed: classification.hoursElapsed,
                    safetyScore: classification.safetyScore,
                    confidence: classification.confidence,
                    probabilities: classification.probabilities,
                    factors: classification.factors,
                    modelVersion: classification.modelVersion,
                    itemResults: classification.itemResults,
                },
                notes: `Auto-created from daily log: ${mealType}`,
            });

            // Find nearby NGOs if safe/urgent
            if (['safe', 'urgent'].includes(classification.status) && req.user.location) {
                suggestedNGOs = await findNearbyNGOs(req.user.location, 50, 10);
                suggestedNGOs = suggestedNGOs.map(ngo => ({
                    _id: ngo._id,
                    name: ngo.name,
                    organization: ngo.organization,
                    phone: ngo.phone,
                    distance: ngo.distance,
                    capacity: ngo.capacity,
                    city: ngo.address?.city,
                }));
            }

            surplusResult = {
                listing,
                classification,
                suggestedNGOs,
            };
        }

        res.status(201).json({ success: true, data: log, surplus: surplusResult });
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

// @route   POST /api/kitchen/surplus
// @desc    List surplus food — classifies safety, returns nearby NGOs to choose from
router.post('/surplus', async (req, res) => {
    try {
        const { foodItems, notes } = req.body;

        // Run ML safety classification
        const classification = classifySurplus(foodItems);

        // Create listing (status = 'pending' — kitchen must pick an NGO)
        const listing = await SurplusListing.create({
            kitchenId: req.user._id,
            foodItems,
            safetyStatus: classification.status,
            classificationDetails: {
                label: classification.label,
                reason: classification.reason,
                destination: classification.destination,
                hoursElapsed: classification.hoursElapsed,
                safetyScore: classification.safetyScore,
                confidence: classification.confidence,
                probabilities: classification.probabilities,
                factors: classification.factors,
                modelVersion: classification.modelVersion,
                itemResults: classification.itemResults,
            },
            notes,
        });

        // Find nearby NGOs for kitchen to choose from (don't auto-match)
        let suggestedNGOs = [];
        if (['safe', 'urgent'].includes(classification.status) && req.user.location) {
            const { findNearbyNGOs } = require('../services/ngoMatcher');
            suggestedNGOs = await findNearbyNGOs(req.user.location, 50, 10);
        }

        res.status(201).json({
            success: true,
            data: listing,
            classification,
            suggestedNGOs: suggestedNGOs.map(ngo => ({
                _id: ngo._id,
                name: ngo.name,
                organization: ngo.organization,
                phone: ngo.phone,
                distance: ngo.distance,
                capacity: ngo.capacity,
                city: ngo.address?.city,
            })),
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

// @route   PATCH /api/kitchen/surplus/:id/select-ngo
// @desc    Kitchen selects an NGO for pickup
router.patch('/surplus/:id/select-ngo', async (req, res) => {
    try {
        const { ngoId, distance } = req.body;
        const listing = await SurplusListing.findOne({ _id: req.params.id, kitchenId: req.user._id });
        if (!listing) {
            return res.status(404).json({ success: false, message: 'Listing not found' });
        }

        listing.matchedNgoId = ngoId;
        listing.matchedNgoDistance = distance;
        listing.status = 'matched';
        await listing.save();

        // Create notification for the selected NGO
        const Notification = require('../models/Notification');
        await Notification.create({
            userId: ngoId,
            type: 'surplus_matched',
            title: '🍽️ New Surplus Available!',
            message: `${req.user.organization || req.user.name} has ${listing.totalQuantity} kg of food for pickup.`,
            data: { surplusId: listing._id, kitchenName: req.user.organization },
        });

        // Push real-time notification via Socket.io
        const io = req.app.get('io');
        if (io) {
            io.to(`user-${ngoId}`).emit('notification', {
                _id: Date.now(),
                type: 'surplus_matched',
                title: '🍽️ New Surplus Available!',
                message: `${req.user.organization || req.user.name} has ${listing.totalQuantity} kg of food for pickup.`,
                createdAt: new Date(),
                read: false,
            });
        }

        await listing.populate('matchedNgoId', 'name organization phone');
        res.json({ success: true, data: listing });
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
