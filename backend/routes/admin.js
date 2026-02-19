const express = require('express');
const User = require('../models/User');
const FoodLog = require('../models/FoodLog');
const SurplusListing = require('../models/SurplusListing');
const Pickup = require('../models/Pickup');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// All admin routes require auth + admin role
router.use(protect, authorize('admin'));

// @route   GET /api/admin/stats
// @desc    Get platform overview statistics
router.get('/stats', async (req, res) => {
    try {
        const [kitchens, ngos, admins, totalLogs, totalSurplus, activePickups, completedPickups] = await Promise.all([
            User.countDocuments({ role: 'kitchen' }),
            User.countDocuments({ role: 'ngo' }),
            User.countDocuments({ role: 'admin' }),
            FoodLog.countDocuments(),
            SurplusListing.countDocuments(),
            Pickup.countDocuments({ status: { $in: ['accepted', 'on_the_way', 'collected'] } }),
            Pickup.countDocuments({ status: 'delivered' }),
        ]);

        // Surplus by status
        const surplusByStatus = await SurplusListing.aggregate([
            { $group: { _id: '$status', count: { $sum: 1 } } },
        ]);

        // Surplus by safety
        const surplusBySafety = await SurplusListing.aggregate([
            { $group: { _id: '$safetyStatus', count: { $sum: 1 } } },
        ]);

        res.json({
            success: true,
            data: {
                users: { kitchens, ngos, admins, total: kitchens + ngos + admins },
                foodLogs: totalLogs,
                surplus: totalSurplus,
                pickups: { active: activePickups, completed: completedPickups },
                surplusByStatus,
                surplusBySafety,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/admin/users
// @desc    List all users with filters
router.get('/users', async (req, res) => {
    try {
        const { role, page = 1, limit = 20 } = req.query;
        const query = {};
        if (role) query.role = role;

        const users = await User.find(query)
            .select('-password')
            .sort({ createdAt: -1 })
            .skip((parseInt(page) - 1) * parseInt(limit))
            .limit(parseInt(limit));

        const total = await User.countDocuments(query);

        res.json({
            success: true,
            data: users,
            pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   PATCH /api/admin/users/:id/approve
// @desc    Approve / disable a user
router.patch('/users/:id/approve', async (req, res) => {
    try {
        const { isApproved } = req.body;
        const user = await User.findByIdAndUpdate(
            req.params.id,
            { isApproved },
            { new: true }
        ).select('-password');

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        res.json({ success: true, data: user });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/admin/surplus
// @desc    View all surplus listings
router.get('/surplus', async (req, res) => {
    try {
        const { status, safety, page = 1, limit = 20 } = req.query;
        const query = {};
        if (status) query.status = status;
        if (safety) query.safetyStatus = safety;

        const listings = await SurplusListing.find(query)
            .populate('kitchenId', 'name organization')
            .populate('matchedNgoId', 'name organization')
            .sort({ createdAt: -1 })
            .skip((parseInt(page) - 1) * parseInt(limit))
            .limit(parseInt(limit));

        const total = await SurplusListing.countDocuments(query);

        res.json({
            success: true,
            data: listings,
            pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
