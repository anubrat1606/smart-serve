const express = require('express');
const FoodLog = require('../models/FoodLog');
const SurplusListing = require('../models/SurplusListing');
const Pickup = require('../models/Pickup');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');
const { calculatePlatformImpact } = require('../services/carbonCalculator');

const router = express.Router();

// All government routes require auth + government/admin role
router.use(protect, authorize('government', 'admin'));

// @route   GET /api/government/dashboard
// @desc    Platform-wide stats for government oversight
router.get('/dashboard', async (req, res) => {
    try {
        const totalKitchens = await User.countDocuments({ role: 'kitchen' });
        const totalNGOs = await User.countDocuments({ role: 'ngo' });
        const totalSurplus = await SurplusListing.countDocuments();
        const totalDelivered = await SurplusListing.countDocuments({ status: 'delivered' });
        const activeSurplus = await SurplusListing.countDocuments({ status: { $in: ['listed', 'matched', 'pickup_confirmed', 'on_the_way'] } });
        const totalBiogasRedirected = await SurplusListing.countDocuments({ status: 'biogas_redirected' });

        // Total quantity
        const quantityAgg = await SurplusListing.aggregate([
            { $group: { _id: null, totalKg: { $sum: '$totalQuantity' } } },
        ]);
        const totalKg = quantityAgg[0]?.totalKg || 0;

        const deliveredAgg = await SurplusListing.aggregate([
            { $match: { status: 'delivered' } },
            { $group: { _id: null, totalKg: { $sum: '$totalQuantity' } } },
        ]);
        const deliveredKg = deliveredAgg[0]?.totalKg || 0;

        // Carbon impact
        const co2Saved = Math.round(deliveredKg * 2.5);
        const estimatedMeals = Math.round(deliveredKg * 3);
        const waterSaved = Math.round(deliveredKg * 1000);

        // Safety distribution
        const safetyDist = await SurplusListing.aggregate([
            { $group: { _id: '$safetyStatus', count: { $sum: 1 }, totalKg: { $sum: '$totalQuantity' } } },
        ]);

        // Monthly trend (last 12 months)
        const monthlyTrend = await SurplusListing.aggregate([
            { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, count: { $sum: 1 }, totalKg: { $sum: '$totalQuantity' } } },
            { $sort: { _id: 1 } },
            { $limit: 12 },
        ]);

        // City breakdown
        const cityBreakdown = await User.aggregate([
            { $match: { role: 'kitchen', 'address.city': { $ne: null } } },
            { $group: { _id: '$address.city', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 10 },
        ]);

        // Kitchen compliance (who's logging food)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        
        // Get all kitchen IDs
        const allKitchenIds = await User.find({ role: 'kitchen' }).distinct('_id');
        
        // Get active kitchens (those who logged food in last 30 days) that still exist
        const activeKitchenIds = await FoodLog.distinct('kitchenId', { 
            date: { $gte: thirtyDaysAgo },
            kitchenId: { $in: allKitchenIds }
        });
        
        // Cap compliance rate at 100% to prevent display issues
        const rawComplianceRate = totalKitchens > 0 ? (activeKitchenIds.length / totalKitchens) * 100 : 0;
        const complianceRate = Math.min(Math.round(rawComplianceRate * 10) / 10, 100);

        res.json({
            success: true,
            data: {
                overview: {
                    totalKitchens, totalNGOs, totalSurplus, totalDelivered, activeSurplus, totalBiogasRedirected,
                    totalKg: Math.round(totalKg * 10) / 10,
                    deliveredKg: Math.round(deliveredKg * 10) / 10,
                    conversionRate: totalSurplus > 0 ? Math.round((totalDelivered / totalSurplus) * 100 * 10) / 10 : 0,
                },
                impact: { co2Saved, estimatedMeals, waterSaved },
                safetyDistribution: safetyDist,
                monthlyTrend,
                cityBreakdown,
                compliance: { activeKitchens: activeKitchenIds.length, totalKitchens, complianceRate },
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/government/surplus
// @desc    View all surplus listings with filters
router.get('/surplus', async (req, res) => {
    try {
        const { status, safety, city, from, to, limit = 50, page = 1 } = req.query;
        const query = {};
        if (status) query.status = status;
        if (safety) query.safetyStatus = safety;
        if (from || to) {
            query.createdAt = {};
            if (from) query.createdAt.$gte = new Date(from);
            if (to) query.createdAt.$lte = new Date(to);
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const listings = await SurplusListing.find(query)
            .populate('kitchenId', 'name organization address phone')
            .populate('matchedNgoId', 'name organization phone')
            .populate('biogasPlantId', 'name address phone')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        // Add kitchen name directly to each record for table display
        const data = listings.map(l => ({
            ...l.toObject(),
            kitchenName: l.kitchenId?.organization || l.kitchenId?.name || 'Unknown',
            ngoName: l.matchedNgoId?.organization || l.matchedNgoId?.name || null,
            biogasPlantName: l.biogasPlantId?.name || null,
        }));

        const total = await SurplusListing.countDocuments(query);

        res.json({ success: true, data, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/government/kitchens
// @desc    All registered kitchens with activity data
router.get('/kitchens', async (req, res) => {
    try {
        const kitchens = await User.find({ role: 'kitchen' }).select('-password').sort({ createdAt: -1 });
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const kitchenData = await Promise.all(kitchens.map(async (k) => {
            const logCount = await FoodLog.countDocuments({ kitchenId: k._id, date: { $gte: thirtyDaysAgo } });
            const surplusCount = await SurplusListing.countDocuments({ kitchenId: k._id });
            return {
                ...k.toObject(),
                recentLogs: logCount,
                totalSurplus: surplusCount,
                isActive: logCount > 0,
            };
        }));

        res.json({ success: true, data: kitchenData });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/government/ngos
// @desc    All registered NGOs with pickup stats
router.get('/ngos', async (req, res) => {
    try {
        const ngos = await User.find({ role: 'ngo' }).select('-password').sort({ createdAt: -1 });

        const ngoData = await Promise.all(ngos.map(async (n) => {
            const pickupStats = await Pickup.aggregate([
                { $match: { ngoId: n._id } },
                { $group: { _id: '$status', count: { $sum: 1 } } },
            ]);
            const delivered = pickupStats.find(s => s._id === 'delivered')?.count || 0;
            const total = pickupStats.reduce((s, p) => s + p.count, 0);
            return {
                ...n.toObject(),
                totalPickups: total,
                deliveredPickups: delivered,
                successRate: total > 0 ? Math.round((delivered / total) * 100) : 0,
            };
        }));

        res.json({ success: true, data: ngoData });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/government/reports
// @desc    Aggregated monthly reports
router.get('/reports', async (req, res) => {
    try {
        const months = parseInt(req.query.months) || 6;

        const monthlyData = await SurplusListing.aggregate([
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
                    totalListings: { $sum: 1 },
                    totalKg: { $sum: '$totalQuantity' },
                    delivered: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] } },
                    deliveredKg: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, '$totalQuantity', 0] } },
                }
            },
            { $sort: { _id: -1 } },
            { $limit: months },
        ]);

        const wasteData = await FoodLog.aggregate([
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
                    totalCooked: { $sum: '$totalCooked' },
                    totalLeftover: { $sum: '$totalLeftover' },
                    totalCostLoss: { $sum: '$costLoss' },
                    logCount: { $sum: 1 },
                }
            },
            { $sort: { _id: -1 } },
            { $limit: months },
        ]);

        res.json({ success: true, data: { monthlyData, wasteData } });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
