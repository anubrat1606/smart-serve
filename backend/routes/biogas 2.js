const express = require('express');
const BiogasPlant = require('../models/BiogasPlant');
const SurplusListing = require('../models/SurplusListing');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');
const { syncBiogasRedirect, updateOrderStatusInFirebase } = require('../config/firebase');

const router = express.Router();

// Public route to get all active biogas plants
router.get('/plants', async (req, res) => {
    try {
        const plants = await BiogasPlant.find({ isActive: true }).sort({ name: 1 });
        res.json({ success: true, data: plants });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Get nearby biogas plants sorted by distance
router.get('/plants/nearby', async (req, res) => {
    try {
        const { lat, lng, maxDistance = 100 } = req.query;

        if (!lat || !lng) {
            // Return all plants if no location provided
            const plants = await BiogasPlant.find({ isActive: true }).sort({ name: 1 });
            return res.json({ success: true, data: plants });
        }

        const latitude = parseFloat(lat);
        const longitude = parseFloat(lng);

        // Try geo query first, fallback to manual haversine
        let plants;
        try {
            plants = await BiogasPlant.find({
                isActive: true,
                location: {
                    $near: {
                        $geometry: { type: 'Point', coordinates: [longitude, latitude] },
                        $maxDistance: parseFloat(maxDistance) * 1000, // km to meters
                    }
                }
            });
        } catch (geoErr) {
            // Fallback: get all plants and calculate distance manually
            plants = await BiogasPlant.find({ isActive: true });
        }

        const plantsWithDistance = plants.map(plant => {
            const plantCoords = plant.location?.coordinates || [0, 0];
            const distance = haversineDistance(latitude, longitude, plantCoords[1], plantCoords[0]);
            return {
                ...plant.toObject(),
                distanceKm: Math.round(distance * 100) / 100,
            };
        }).filter(p => p.distanceKm <= parseFloat(maxDistance));

        plantsWithDistance.sort((a, b) => a.distanceKm - b.distanceKm);

        res.json({ success: true, data: plantsWithDistance });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Protected routes below
router.use(protect);

// Redirect surplus to biogas plant (kitchen, ngo, admin, or government can do this)
router.post('/redirect/:surplusId', authorize('kitchen', 'ngo', 'admin', 'government'), async (req, res) => {
    try {
        const { plantId, reason } = req.body;
        const listing = await SurplusListing.findById(req.params.surplusId)
            .populate('kitchenId', 'name organization location');

        if (!listing) {
            return res.status(404).json({ success: false, message: 'Surplus listing not found' });
        }

        // Find the biogas plant
        let plant;
        if (plantId) {
            plant = await BiogasPlant.findById(plantId);
        } else {
            // Auto-find nearest plant
            const kitchenCoords = listing.kitchenId?.location?.coordinates || [0, 0];
            const plants = await BiogasPlant.find({ isActive: true });
            const plantsWithDistance = plants.map(p => ({
                ...p.toObject(),
                distanceKm: haversineDistance(
                    kitchenCoords[1], kitchenCoords[0],
                    p.location?.coordinates?.[1] || 0, p.location?.coordinates?.[0] || 0
                ),
            })).sort((a, b) => a.distanceKm - b.distanceKm);

            if (plantsWithDistance.length > 0) {
                plant = await BiogasPlant.findById(plantsWithDistance[0]._id);
            }
        }

        if (!plant) {
            return res.status(404).json({ success: false, message: 'No biogas plant available' });
        }

        // Update surplus listing
        listing.status = 'biogas_redirected';
        listing.biogasPlantId = plant._id;
        listing.biogasRedirectReason = reason || `Food classified as ${listing.safetyStatus} — redirected to biogas plant`;
        listing.biogasRedirectedAt = new Date();
        await listing.save();

        // Update plant load
        plant.currentLoadKg += listing.totalQuantity;
        plant.totalWasteProcessedKg += listing.totalQuantity;
        // Estimate biogas production (approx 100 liters per kg of food waste)
        plant.totalBiogasProducedLiters += listing.totalQuantity * 100;
        await plant.save();

        // Sync to Firebase
        await syncBiogasRedirect(listing._id, {
            plantId: plant._id.toString(),
            plantName: plant.name,
            plantCity: plant.address?.city || '',
            wasteKg: listing.totalQuantity,
            safetyStatus: listing.safetyStatus,
            reason: listing.biogasRedirectReason,
            kitchenName: listing.kitchenId?.organization || listing.kitchenId?.name || '',
        });

        // Emit socket event
        const io = req.app.get('io');
        if (io) {
            io.emit('surplus-status-update', {
                surplusId: listing._id,
                status: 'biogas_redirected',
                biogasPlantName: plant.name,
                kitchenName: listing.kitchenId?.organization || listing.kitchenId?.name,
                totalQuantity: listing.totalQuantity,
                timestamp: new Date().toISOString(),
            });

            io.emit('biogas-redirect', {
                surplusId: listing._id,
                plantId: plant._id,
                plantName: plant.name,
                wasteKg: listing.totalQuantity,
                safetyStatus: listing.safetyStatus,
                timestamp: new Date().toISOString(),
            });
        }

        res.json({
            success: true,
            data: {
                listing: listing.toObject(),
                plant: {
                    _id: plant._id,
                    name: plant.name,
                    address: plant.address,
                    phone: plant.phone,
                    distanceKm: req.body.distance || null,
                },
            },
            message: `Food redirected to ${plant.name} for biogas conversion`,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Auto-redirect unsafe/spoiled food to nearest biogas plant
router.post('/auto-redirect/:surplusId', authorize('kitchen', 'admin', 'government'), async (req, res) => {
    try {
        const listing = await SurplusListing.findById(req.params.surplusId)
            .populate('kitchenId', 'name organization location');

        if (!listing) {
            return res.status(404).json({ success: false, message: 'Surplus not found' });
        }

        if (!['unsafe', 'spoiled'].includes(listing.safetyStatus)) {
            return res.status(400).json({
                success: false,
                message: 'Only unsafe or spoiled food can be auto-redirected to biogas plants',
            });
        }

        // Find nearest biogas plant
        const kitchenCoords = listing.kitchenId?.location?.coordinates || [0, 0];
        const plants = await BiogasPlant.find({ isActive: true });

        if (plants.length === 0) {
            return res.status(404).json({ success: false, message: 'No biogas plants registered in the system' });
        }

        const plantsWithDistance = plants.map(p => ({
            ...p.toObject(),
            distanceKm: haversineDistance(
                kitchenCoords[1], kitchenCoords[0],
                p.location?.coordinates?.[1] || 0, p.location?.coordinates?.[0] || 0
            ),
        })).sort((a, b) => a.distanceKm - b.distanceKm);

        const nearestPlant = plantsWithDistance[0];
        const plant = await BiogasPlant.findById(nearestPlant._id);

        listing.status = 'biogas_redirected';
        listing.biogasPlantId = plant._id;
        listing.biogasRedirectReason = `Auto-redirected: Food classified as "${listing.classificationDetails?.label || listing.safetyStatus}" — not fit for human consumption`;
        listing.biogasRedirectedAt = new Date();
        await listing.save();

        plant.currentLoadKg += listing.totalQuantity;
        plant.totalWasteProcessedKg += listing.totalQuantity;
        plant.totalBiogasProducedLiters += listing.totalQuantity * 100;
        await plant.save();

        // Sync to Firebase
        await syncBiogasRedirect(listing._id, {
            plantId: plant._id.toString(),
            plantName: plant.name,
            plantCity: plant.address?.city || '',
            wasteKg: listing.totalQuantity,
            safetyStatus: listing.safetyStatus,
            reason: listing.biogasRedirectReason,
            kitchenName: listing.kitchenId?.organization || listing.kitchenId?.name || '',
        });

        const io = req.app.get('io');
        if (io) {
            io.emit('surplus-status-update', {
                surplusId: listing._id,
                status: 'biogas_redirected',
                biogasPlantName: plant.name,
                kitchenName: listing.kitchenId?.organization || listing.kitchenId?.name,
                totalQuantity: listing.totalQuantity,
                timestamp: new Date().toISOString(),
            });
        }

        res.json({
            success: true,
            data: {
                listing: listing.toObject(),
                plant: {
                    _id: plant._id,
                    name: plant.name,
                    address: plant.address,
                    phone: plant.phone,
                    distanceKm: nearestPlant.distanceKm,
                },
            },
            message: `Unsafe food auto-redirected to nearest biogas plant: ${plant.name} (${nearestPlant.distanceKm} km)`,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Get biogas plant stats (government/admin)
router.get('/stats', authorize('government', 'admin'), async (req, res) => {
    try {
        const plants = await BiogasPlant.find();
        const totalPlants = plants.length;
        const activePlants = plants.filter(p => p.isActive).length;
        const totalWasteProcessed = plants.reduce((sum, p) => sum + p.totalWasteProcessedKg, 0);
        const totalBiogasProduced = plants.reduce((sum, p) => sum + p.totalBiogasProducedLiters, 0);
        const totalCapacity = plants.reduce((sum, p) => sum + p.capacityKgPerDay, 0);
        const currentLoad = plants.reduce((sum, p) => sum + p.currentLoadKg, 0);

        const redirectedCount = await SurplusListing.countDocuments({ status: 'biogas_redirected' });
        const redirectedAgg = await SurplusListing.aggregate([
            { $match: { status: 'biogas_redirected' } },
            { $group: { _id: null, totalKg: { $sum: '$totalQuantity' } } },
        ]);
        const redirectedKg = redirectedAgg[0]?.totalKg || 0;

        // Estimated environmental impact
        const co2Offset = Math.round(redirectedKg * 0.5); // 0.5 kg CO2 offset per kg of food waste to biogas
        const methanePreventedKg = Math.round(redirectedKg * 0.06); // 60g methane per kg food waste in landfill
        const energyGeneratedKWh = Math.round(totalBiogasProduced * 0.006); // ~6 Wh per liter of biogas

        res.json({
            success: true,
            data: {
                overview: {
                    totalPlants,
                    activePlants,
                    totalCapacityKgPerDay: totalCapacity,
                    currentLoadKg: currentLoad,
                    utilizationRate: totalCapacity > 0 ? Math.round((currentLoad / totalCapacity) * 100) : 0,
                },
                processing: {
                    totalWasteProcessedKg: Math.round(totalWasteProcessed),
                    totalBiogasProducedLiters: Math.round(totalBiogasProduced),
                    totalRedirected: redirectedCount,
                    totalRedirectedKg: Math.round(redirectedKg),
                },
                environmentalImpact: {
                    co2OffsetKg: co2Offset,
                    methanePreventedKg,
                    energyGeneratedKWh,
                },
                plants: plants.map(p => ({
                    _id: p._id,
                    name: p.name,
                    city: p.address?.city || '',
                    isActive: p.isActive,
                    capacityKgPerDay: p.capacityKgPerDay,
                    currentLoadKg: p.currentLoadKg,
                    totalProcessedKg: p.totalWasteProcessedKg,
                    totalBiogasLiters: p.totalBiogasProducedLiters,
                })),
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Admin: Create biogas plant
router.post('/plants', authorize('admin', 'government'), async (req, res) => {
    try {
        const plant = await BiogasPlant.create(req.body);
        res.status(201).json({ success: true, data: plant });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Admin: Update biogas plant
router.put('/plants/:id', authorize('admin', 'government'), async (req, res) => {
    try {
        const plant = await BiogasPlant.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
        if (!plant) return res.status(404).json({ success: false, message: 'Plant not found' });
        res.json({ success: true, data: plant });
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
