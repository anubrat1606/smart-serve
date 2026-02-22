const express = require('express');\nconst multer = require('multer');\nconst path = require('path');\nconst SurplusListing = require('../models/SurplusListing');\nconst Pickup = require('../models/Pickup');\nconst User = require('../models/User');\nconst { protect, authorize } = require('../middleware/auth');\nconst { updateOrderStatusInFirebase } = require('../config/firebase');

const router = express.Router();

// Multer config for photo proof uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, path.join(__dirname, '../uploads')),
    filename: (req, file, cb) => {
        const uniqueName = `proof_${Date.now()}_${Math.round(Math.random() * 1E9)}${path.extname(file.originalname)}`;
        cb(null, uniqueName);
    },
});
const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    fileFilter: (req, file, cb) => {
        const allowed = /jpeg|jpg|png|webp/;
        const valid = allowed.test(path.extname(file.originalname).toLowerCase()) && allowed.test(file.mimetype);
        cb(valid ? null : new Error('Only image files are allowed'), valid);
    },
});

// All NGO routes require auth + ngo role
router.use(protect, authorize('ngo', 'admin'));

// ─── NEARBY SURPLUS ───────────────────────────────────────────

// @route   GET /api/ngo/surplus/nearby
// @desc    View nearby surplus listings available for pickup
router.get('/surplus/nearby', async (req, res) => {
    try {
        const listings = await SurplusListing.find({
            status: { $in: ['listed', 'matched'] },
            safetyStatus: { $in: ['safe', 'urgent'] },
        })
            .populate('kitchenId', 'name organization phone address location')
            .sort({ createdAt: -1 });

        // Calculate distance from NGO if location available
        const ngoLoc = req.user.location?.coordinates;
        const results = listings.map(listing => {
            const kitchenLoc = listing.kitchenId?.location?.coordinates;
            let distance = null;
            if (ngoLoc && kitchenLoc && ngoLoc[0] !== 0 && kitchenLoc[0] !== 0) {
                distance = haversineDistance(ngoLoc[1], ngoLoc[0], kitchenLoc[1], kitchenLoc[0]);
                distance = Math.round(distance * 100) / 100;
            }
            return {
                ...listing.toObject(),
                distanceKm: distance,
            };
        });

        // Sort by distance if available
        results.sort((a, b) => {
            if (a.distanceKm === null) return 1;
            if (b.distanceKm === null) return -1;
            return a.distanceKm - b.distanceKm;
        });

        res.json({ success: true, data: results });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// ─── ACCEPT PICKUP ─────────────────────────────────────────────

// @route   POST /api/ngo/pickup/:surplusId/accept
// @desc    Accept a surplus listing for pickup
router.post('/pickup/:surplusId/accept', async (req, res) => {
    try {
        const { volunteerName, volunteerPhone, notes } = req.body;
        const listing = await SurplusListing.findById(req.params.surplusId);

        if (!listing) {
            return res.status(404).json({ success: false, message: 'Listing not found' });
        }
        if (!['listed', 'matched'].includes(listing.status)) {
            return res.status(400).json({ success: false, message: 'This listing is no longer available' });
        }

        // Create pickup record
        const pickup = await Pickup.create({
            surplusId: listing._id,
            ngoId: req.user._id,
            kitchenId: listing.kitchenId,
            volunteerName: volunteerName || '',
            volunteerPhone: volunteerPhone || '',
            notes,
        });

        // Update listing status
        listing.matchedNgoId = req.user._id;
        listing.status = 'pickup_confirmed';
        await listing.save();

        res.status(201).json({ success: true, data: pickup });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// ─── UPDATE PICKUP STATUS ─────────────────────────────────────

// @route   PATCH /api/ngo/pickup/:id/status
// @desc    Update pickup status (on_the_way, collected, delivered)
router.patch('/pickup/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        const validStatuses = ['on_the_way', 'collected', 'delivered'];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({ success: false, message: `Status must be one of: ${validStatuses.join(', ')}` });
        }

        const pickup = await Pickup.findOne({ _id: req.params.id, ngoId: req.user._id });
        if (!pickup) {
            return res.status(404).json({ success: false, message: 'Pickup not found' });
        }

        pickup.status = status;
        if (status === 'delivered') {
            pickup.deliveredAt = new Date();
        }
        await pickup.save();

        // Sync status to surplus listing
        await SurplusListing.findByIdAndUpdate(pickup.surplusId, { status });

        // Sync to Firebase RTDB
        updateOrderStatusInFirebase(pickup.surplusId, {
            status,
            ngoName: req.user.organization || req.user.name,
        });

        // Emit real-time event
        const io = req.app.get('io');
        if (io) {
            io.emit('surplus-status-update', {
                surplusId: pickup.surplusId,
                status,
                ngoName: req.user.organization || req.user.name,
                timestamp: new Date().toISOString(),
            });
        }

        res.json({ success: true, data: pickup });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// ─── UPLOAD PROOF ─────────────────────────────────────────────

// @route   POST /api/ngo/pickup/:id/proof
// @desc    Upload delivery photo proof
router.post('/pickup/:id/proof', upload.single('photo'), async (req, res) => {
    try {
        const pickup = await Pickup.findOne({ _id: req.params.id, ngoId: req.user._id });
        if (!pickup) {
            return res.status(404).json({ success: false, message: 'Pickup not found' });
        }

        if (!req.file) {
            return res.status(400).json({ success: false, message: 'Photo is required' });
        }

        pickup.photoProofUrl = `/uploads/${req.file.filename}`;
        pickup.status = 'delivered';
        pickup.deliveredAt = new Date();
        await pickup.save();

        // Sync to surplus listing
        await SurplusListing.findByIdAndUpdate(pickup.surplusId, {
            status: 'delivered',
            photoProofUrl: pickup.photoProofUrl,
        });

        res.json({ success: true, data: pickup });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// ─── NGO DASHBOARD ────────────────────────────────────────────

// @route   GET /api/ngo/dashboard
// @desc    Get NGO dashboard — active pickups, history, impact
router.get('/dashboard', async (req, res) => {
    try {
        const activePickups = await Pickup.find({
            ngoId: req.user._id,
            status: { $in: ['accepted', 'on_the_way', 'collected'] },
        })
            .populate('surplusId')
            .populate('kitchenId', 'name organization phone address')
            .sort({ createdAt: -1 });

        const completedPickups = await Pickup.find({
            ngoId: req.user._id,
            status: 'delivered',
        })
            .populate('surplusId')
            .populate('kitchenId', 'name organization phone address')
            .sort({ deliveredAt: -1 })
            .limit(20);

        const totalDelivered = await Pickup.countDocuments({ ngoId: req.user._id, status: 'delivered' });

        // Calculate total quantity delivered
        const impactAgg = await Pickup.aggregate([
            { $match: { ngoId: req.user._id, status: 'delivered' } },
            { $lookup: { from: 'surpluslistings', localField: 'surplusId', foreignField: '_id', as: 'surplus' } },
            { $unwind: { path: '$surplus', preserveNullAndEmptyArrays: true } },
            {
                $group: {
                    _id: null,
                    totalQuantity: { $sum: '$surplus.totalQuantity' },
                    totalPickups: { $sum: 1 },
                }
            },
        ]);

        res.json({
            success: true,
            data: {
                activePickups,
                recentDeliveries: completedPickups,
                impact: {
                    totalDelivered,
                    totalQuantityKg: impactAgg[0]?.totalQuantity || 0,
                    estimatedMeals: Math.round((impactAgg[0]?.totalQuantity || 0) * 3), // ~3 meals per kg
                },
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Haversine helper
function haversineDistance(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

module.exports = router;
