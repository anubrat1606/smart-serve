const User = require('../models/User');

/**
 * Find nearest NGOs to a kitchen's location
 * Uses MongoDB $geoNear or manual distance calculation
 */
async function findNearbyNGOs(kitchenLocation, maxDistanceKm = 50, limit = 10) {
    try {
        const ngos = await User.find({
            role: 'ngo',
            isApproved: true,
            'location.coordinates': { $ne: [0, 0] },
        }).select('name organization phone address location capacity');

        // Calculate distance for each NGO
        const ngosWithDistance = ngos.map(ngo => {
            const distance = haversineDistance(
                kitchenLocation.coordinates[1], kitchenLocation.coordinates[0],
                ngo.location.coordinates[1], ngo.location.coordinates[0]
            );
            return {
                ...ngo.toObject(),
                distance: Math.round(distance * 100) / 100,
            };
        });

        // Filter by max distance and sort by nearest
        return ngosWithDistance
            .filter(ngo => ngo.distance <= maxDistanceKm)
            .sort((a, b) => a.distance - b.distance)
            .slice(0, limit);
    } catch (error) {
        console.error('Error finding nearby NGOs:', error);
        return [];
    }
}

/**
 * Auto-match surplus to the best NGO
 * Considers distance + capacity
 */
async function matchSurplusToNGO(kitchenLocation, surplusQuantity) {
    const nearbyNGOs = await findNearbyNGOs(kitchenLocation, 50, 20);

    if (nearbyNGOs.length === 0) return null;

    // Score: lower distance is better, higher capacity is better
    const scored = nearbyNGOs.map(ngo => ({
        ...ngo,
        score: (1 / (ngo.distance + 1)) * (ngo.capacity > 0 ? Math.min(ngo.capacity / surplusQuantity, 2) : 1),
    }));

    scored.sort((a, b) => b.score - a.score);
    return scored[0];
}

/**
 * Haversine formula — distance between two lat/lng in km
 */
function haversineDistance(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

function toRad(deg) {
    return deg * (Math.PI / 180);
}

module.exports = { findNearbyNGOs, matchSurplusToNGO, haversineDistance };
