const express = require('express');
const FoodLog = require('../models/FoodLog');
const SurplusListing = require('../models/SurplusListing');
const MenuTemplate = require('../models/MenuTemplate');
const BiogasPlant = require('../models/BiogasPlant');
const { protect, authorize } = require('../middleware/auth');
const { classifySurplus } = require('../services/safetyClassifier');
const { matchSurplusToNGO } = require('../services/ngoMatcher');
const { findNearbyNGOs } = require('../services/ngoMatcher');
const { generateSuggestions } = require('../services/smartSuggestions');
const { syncOrderToFirebase, updateOrderStatusInFirebase, syncBiogasRedirect } = require('../config/firebase');
const { logFoodLogCreate, extractMetadata } = require('../middleware/auditLogger');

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
    const startTime = Date.now();
    
    try {
        const { date, mealType, items, notes } = req.body;
        
        // Validate required fields
        if (!mealType) {
            return res.status(400).json({ 
                success: false, 
                message: 'Meal period is required',
                responseTime: Date.now() - startTime
            });
        }
        
        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ 
                success: false, 
                message: 'At least one food item is required',
                responseTime: Date.now() - startTime
            });
        }
        
        // Validate each item
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            
            if (!item.name || item.name.trim().length === 0) {
                return res.status(400).json({ 
                    success: false, 
                    message: `Food type must be a non-empty string (item ${i + 1})`,
                    responseTime: Date.now() - startTime
                });
            }
            
            if (typeof item.quantityCooked !== 'number' || item.quantityCooked <= 0) {
                return res.status(400).json({ 
                    success: false, 
                    message: `Quantity produced must be a positive number (item ${i + 1}: ${item.name})`,
                    responseTime: Date.now() - startTime
                });
            }
            
            if (typeof item.quantityLeftover !== 'number' || item.quantityLeftover < 0) {
                return res.status(400).json({ 
                    success: false, 
                    message: `Quantity leftover must be non-negative (item ${i + 1}: ${item.name})`,
                    responseTime: Date.now() - startTime
                });
            }
            
            if (item.quantityLeftover > item.quantityCooked) {
                return res.status(400).json({ 
                    success: false, 
                    message: `Quantity leftover cannot exceed quantity produced (item ${i + 1}: ${item.name})`,
                    responseTime: Date.now() - startTime
                });
            }
        }
        
        // Validate date
        const logDate = date ? new Date(date) : new Date();
        if (isNaN(logDate.getTime())) {
            return res.status(400).json({ 
                success: false, 
                message: 'Timestamp must be a valid date',
                responseTime: Date.now() - startTime
            });
        }
        
        if (logDate > new Date()) {
            return res.status(400).json({ 
                success: false, 
                message: 'Timestamp cannot be in the future',
                responseTime: Date.now() - startTime
            });
        }
        
        // Validate mealType
        const validMealTypes = ['breakfast', 'lunch', 'dinner', 'snack'];
        if (!validMealTypes.includes(mealType)) {
            return res.status(400).json({ 
                success: false, 
                message: 'Meal period must be one of: breakfast, lunch, dinner, snack',
                responseTime: Date.now() - startTime
            });
        }
        
        const log = await FoodLog.create({
            kitchenId: req.user._id,
            date: logDate,
            mealType,
            items,
            notes,
        });

        // Create audit log entry for FoodLog creation (Requirements 16.1, 16.2)
        await logFoodLogCreate(log, req.user, extractMetadata(req));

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

        const responseTime = Date.now() - startTime;
        res.status(201).json({ 
            success: true, 
            data: log, 
            surplus: surplusResult,
            responseTime 
        });
    } catch (error) {
        const responseTime = Date.now() - startTime;
        
        // Handle Mongoose validation errors
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({ 
                success: false, 
                message: messages.join('; '),
                responseTime
            });
        }
        
        res.status(500).json({ 
            success: false, 
            message: error.message,
            responseTime
        });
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

// @route   PUT /api/kitchen/food-log/:id
// @desc    Update a food log entry
router.put('/food-log/:id', async (req, res) => {
    try {
        const { logFoodLogUpdate, extractMetadata } = require('../middleware/auditLogger');
        
        // Find the existing log
        const existingLog = await FoodLog.findOne({ 
            _id: req.params.id, 
            kitchenId: req.user._id 
        });
        
        if (!existingLog) {
            return res.status(404).json({ 
                success: false, 
                message: 'Food log not found' 
            });
        }
        
        // Store the before state
        const beforeState = existingLog.toObject();
        
        // Update the log
        const { date, mealType, items, notes } = req.body;
        const updateData = {};
        
        if (date) updateData.date = new Date(date);
        if (mealType) updateData.mealType = mealType;
        if (items) updateData.items = items;
        if (notes !== undefined) updateData.notes = notes;
        
        const updatedLog = await FoodLog.findOneAndUpdate(
            { _id: req.params.id, kitchenId: req.user._id },
            updateData,
            { new: true, runValidators: true }
        );
        
        // Create audit log entry for FoodLog update (Requirements 16.1, 16.2)
        await logFoodLogUpdate(beforeState, updatedLog.toObject(), req.user, extractMetadata(req));
        
        res.json({ success: true, data: updatedLog });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   DELETE /api/kitchen/food-log/:id
// @desc    Delete a food log entry
router.delete('/food-log/:id', async (req, res) => {
    try {
        const { logFoodLogDelete, extractMetadata } = require('../middleware/auditLogger');
        
        // Find the log to delete
        const log = await FoodLog.findOne({ 
            _id: req.params.id, 
            kitchenId: req.user._id 
        });
        
        if (!log) {
            return res.status(404).json({ 
                success: false, 
                message: 'Food log not found' 
            });
        }
        
        // Store the state before deletion
        const beforeState = log.toObject();
        
        // Delete the log
        await FoodLog.findByIdAndDelete(req.params.id);
        
        // Create audit log entry for FoodLog deletion (Requirements 16.1, 16.2)
        await logFoodLogDelete({ ...beforeState, _id: req.params.id }, req.user, extractMetadata(req));
        
        res.json({ success: true, message: 'Food log deleted' });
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
        let nearestBiogasPlant = null;

        if (['safe', 'urgent'].includes(classification.status) && req.user.location) {
            const { findNearbyNGOs } = require('../services/ngoMatcher');
            suggestedNGOs = await findNearbyNGOs(req.user.location, 50, 10);
        }

        // If food is unsafe/spoiled, auto-find nearest biogas plant
        if (['unsafe', 'spoiled'].includes(classification.status)) {
            const kitchenCoords = req.user.location?.coordinates || [0, 0];
            const plants = await BiogasPlant.find({ isActive: true });
            if (plants.length > 0) {
                const plantsWithDistance = plants.map(p => ({
                    ...p.toObject(),
                    distanceKm: haversineDistance(
                        kitchenCoords[1], kitchenCoords[0],
                        p.location?.coordinates?.[1] || 0, p.location?.coordinates?.[0] || 0
                    ),
                })).sort((a, b) => a.distanceKm - b.distanceKm);
                nearestBiogasPlant = plantsWithDistance[0];
            }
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
            nearestBiogasPlant: nearestBiogasPlant ? {
                _id: nearestBiogasPlant._id,
                name: nearestBiogasPlant.name,
                address: nearestBiogasPlant.address,
                phone: nearestBiogasPlant.phone,
                distanceKm: nearestBiogasPlant.distanceKm,
                capacityKgPerDay: nearestBiogasPlant.capacityKgPerDay,
            } : null,
        });

        // Sync to Firebase RTDB for real-time cross-dashboard sync
        syncOrderToFirebase({
            ...listing.toObject(),
            kitchenName: req.user.organization || req.user.name,
        });

        // Emit real-time event via Socket.io
        const io = req.app.get('io');
        if (io) {
            io.emit('surplus-status-update', {
                surplusId: listing._id,
                status: listing.status,
                safetyStatus: classification.status,
                kitchenName: req.user.organization || req.user.name,
                totalQuantity: listing.totalQuantity,
                timestamp: new Date().toISOString(),
            });
        }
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

// @route   DELETE /api/kitchen/surplus/:id
// @desc    Delete a surplus listing (only if status is 'listed')
router.delete('/surplus/:id', async (req, res) => {
    try {
        const listing = await SurplusListing.findOne({ _id: req.params.id, kitchenId: req.user._id });
        if (!listing) {
            return res.status(404).json({ success: false, message: 'Listing not found' });
        }
        if (listing.status !== 'listed') {
            return res.status(400).json({ success: false, message: 'Cannot delete a listing that has already been matched or picked up' });
        }
        await SurplusListing.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: 'Surplus listing deleted' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   PUT /api/kitchen/surplus/:id
// @desc    Edit a surplus listing (only if status is 'listed') — re-runs classification
router.put('/surplus/:id', async (req, res) => {
    try {
        const listing = await SurplusListing.findOne({ _id: req.params.id, kitchenId: req.user._id });
        if (!listing) {
            return res.status(404).json({ success: false, message: 'Listing not found' });
        }
        if (listing.status !== 'listed') {
            return res.status(400).json({ success: false, message: 'Cannot edit a listing that has already been matched or picked up' });
        }

        const { foodItems, notes } = req.body;
        const classification = classifySurplus(foodItems);

        listing.foodItems = foodItems;
        listing.safetyStatus = classification.status;
        listing.classificationDetails = {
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
        };
        if (notes !== undefined) listing.notes = notes;
        await listing.save();

        res.json({ success: true, data: listing, classification });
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

        // Sync to Firebase RTDB
        updateOrderStatusInFirebase(listing._id, {
            status: 'matched',
            matchedNgoId: ngoId,
            ngoName: listing.matchedNgoId?.organization || listing.matchedNgoId?.name || '',
        });

        // Emit real-time event
        io.emit('surplus-status-update', {
            surplusId: listing._id,
            status: 'matched',
            kitchenName: req.user.organization || req.user.name,
            ngoName: listing.matchedNgoId?.organization || listing.matchedNgoId?.name,
            timestamp: new Date().toISOString(),
        });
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

        // Sync to Firebase RTDB
        updateOrderStatusInFirebase(listing._id, { status: 'pickup_confirmed' });

        // Emit real-time event
        const io = req.app.get('io');
        if (io) {
            io.emit('surplus-status-update', {
                surplusId: listing._id,
                status: 'pickup_confirmed',
                kitchenName: req.user.organization || req.user.name,
                timestamp: new Date().toISOString(),
            });
        }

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

        // ─── NEW: Meal-Type Breakdown ─────────────────────────
        const mealTypes = ['breakfast', 'lunch', 'dinner', 'snack'];
        const mealTypeBreakdown = mealTypes.map(meal => {
            const mealLogs = logs.filter(l => l.mealType === meal);
            const cooked = mealLogs.reduce((s, l) => s + l.totalCooked, 0);
            const leftover = mealLogs.reduce((s, l) => s + l.totalLeftover, 0);
            const cost = Math.round(mealLogs.reduce((s, l) => s + l.costLoss, 0));
            return {
                mealType: meal,
                count: mealLogs.length,
                totalCooked: Math.round(cooked * 10) / 10,
                totalLeftover: Math.round(leftover * 10) / 10,
                wastePercent: cooked > 0 ? Math.round((leftover / cooked) * 100 * 10) / 10 : 0,
                costLoss: cost,
            };
        }).filter(m => m.count > 0);

        // ─── NEW: Top Wasted Items Leaderboard ────────────────
        const itemMap = {};
        for (const log of logs) {
            for (const item of log.items || []) {
                const key = item.name?.toLowerCase().trim();
                if (!key) continue;
                if (!itemMap[key]) {
                    itemMap[key] = { name: item.name, totalCooked: 0, totalLeftover: 0, totalCostLoss: 0, occurrences: 0 };
                }
                itemMap[key].totalCooked += item.quantityCooked || 0;
                itemMap[key].totalLeftover += item.quantityLeftover || 0;
                itemMap[key].totalCostLoss += (item.quantityLeftover || 0) * (item.costPerUnit || 0);
                itemMap[key].occurrences += 1;
            }
        }
        const topWastedItems = Object.values(itemMap)
            .map(i => ({
                ...i,
                totalCooked: Math.round(i.totalCooked * 10) / 10,
                totalLeftover: Math.round(i.totalLeftover * 10) / 10,
                totalCostLoss: Math.round(i.totalCostLoss),
                wastePercent: i.totalCooked > 0 ? Math.round((i.totalLeftover / i.totalCooked) * 100 * 10) / 10 : 0,
            }))
            .filter(i => i.totalLeftover > 0)
            .sort((a, b) => b.totalLeftover - a.totalLeftover)
            .slice(0, 10);

        // ─── NEW: Surplus → Donation Conversion ───────────────
        const surplusConversionAgg = await SurplusListing.aggregate([
            { $match: { kitchenId: req.user._id } },
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 },
                    totalKg: { $sum: '$totalQuantity' },
                }
            },
        ]);
        const conversionMap = {};
        let totalSurplus = 0;
        for (const s of surplusConversionAgg) {
            conversionMap[s._id] = { count: s.count, totalKg: Math.round(s.totalKg * 10) / 10 };
            totalSurplus += s.count;
        }
        const deliveredCount = conversionMap.delivered?.count || 0;
        const surplusConversion = {
            total: totalSurplus,
            byStatus: conversionMap,
            delivered: deliveredCount,
            conversionRate: totalSurplus > 0 ? Math.round((deliveredCount / totalSurplus) * 100 * 10) / 10 : 0,
        };

        // ─── NEW: Food Type Distribution ──────────────────────
        const foodTypeDistribution = await SurplusListing.aggregate([
            { $match: { kitchenId: req.user._id } },
            { $unwind: '$foodItems' },
            {
                $group: {
                    _id: '$foodItems.foodType',
                    count: { $sum: 1 },
                    totalKg: { $sum: '$foodItems.quantity' },
                }
            },
            { $sort: { totalKg: -1 } },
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
                mealTypeBreakdown,
                topWastedItems,
                surplusConversion,
                foodTypeDistribution,
                suggestions,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Haversine distance helper
function haversineDistance(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

module.exports = router;
