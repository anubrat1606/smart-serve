const express = require('express');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// @route   POST /api/tracking/update
// @desc    Volunteer broadcasts their GPS location
router.post('/update', async (req, res) => {
    try {
        const { pickupId, latitude, longitude } = req.body;
        const io = req.app.get('io');
        if (io) {
            io.to(`pickup-${pickupId}`).emit('location-update', {
                pickupId,
                latitude,
                longitude,
                volunteerId: req.user._id,
                volunteerName: req.user.name,
                timestamp: new Date().toISOString(),
            });
        }
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   POST /api/tracking/subscribe
// @desc    Subscribe to a pickup's location updates
router.post('/subscribe', async (req, res) => {
    try {
        const { pickupId } = req.body;
        // The actual subscription happens via Socket.io on the client
        res.json({ success: true, room: `pickup-${pickupId}` });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
