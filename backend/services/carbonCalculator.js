/**
 * Carbon Footprint Calculator
 * Based on EPA WARM model: ~2.5 kg CO₂e per kg food waste sent to landfill
 * Additional factors: transportation, refrigeration, methane from decomposition
 */

const CO2_PER_KG_FOOD_WASTE = 2.53;       // kg CO₂e saved per kg food redistributed
const METHANE_FACTOR = 0.9;                // Additional methane avoidance factor
const TRANSPORT_EMISSION_PER_KM = 0.21;    // kg CO₂ per km for delivery vehicle
const AVG_DELIVERY_DISTANCE_KM = 5;        // Average delivery distance

const FOOD_TYPE_FACTORS = {
    'cooked_rice': { co2: 2.7, water: 2500 },
    'cooked_dal': { co2: 0.9, water: 1500 },
    'bread': { co2: 1.1, water: 1600 },
    'vegetables': { co2: 0.5, water: 300 },
    'fruits': { co2: 0.4, water: 800 },
    'dairy': { co2: 3.2, water: 1000 },
    'meat': { co2: 7.0, water: 15400 },
    'cooked_meat': { co2: 7.0, water: 15400 },
    'bakery': { co2: 1.5, water: 1700 },
    'default': { co2: 2.53, water: 1500 },
};

/**
 * Calculate carbon savings for a single delivery
 */
function calculateDeliverySavings(foodItems, distanceKm = AVG_DELIVERY_DISTANCE_KM) {
    let totalCO2Saved = 0;
    let totalWaterSaved = 0;
    let totalWeight = 0;

    for (const item of foodItems) {
        const weight = item.quantity || item.weight || 1;
        const type = item.foodType || item.name || 'default';
        const factors = FOOD_TYPE_FACTORS[type.toLowerCase().replace(/\s+/g, '_')] || FOOD_TYPE_FACTORS.default;

        const co2Saved = weight * factors.co2 * METHANE_FACTOR;
        const waterSaved = weight * factors.water;

        totalCO2Saved += co2Saved;
        totalWaterSaved += waterSaved;
        totalWeight += weight;
    }

    // Subtract transport emissions
    const transportEmissions = distanceKm * TRANSPORT_EMISSION_PER_KM;
    const netCO2Saved = Math.max(0, totalCO2Saved - transportEmissions);

    return {
        co2SavedKg: Math.round(netCO2Saved * 100) / 100,
        waterSavedLiters: Math.round(totalWaterSaved),
        foodRedistributedKg: Math.round(totalWeight * 100) / 100,
        transportEmissionsKg: Math.round(transportEmissions * 100) / 100,
        equivalents: {
            treesEquivalent: Math.round((netCO2Saved / 21) * 10) / 10,   // 1 tree absorbs ~21 kg CO₂/year
            carKmEquivalent: Math.round(netCO2Saved / 0.21),              // avg car emits 0.21 kg/km
            mealsEquivalent: Math.round(totalWeight * 2.5),                // ~2.5 meals per kg
        },
    };
}

/**
 * Calculate aggregate carbon stats across all delivered pickups
 */
async function calculatePlatformImpact(Pickup, SurplusListing) {
    const deliveredPickups = await Pickup.find({ status: 'delivered' })
        .populate('surplusId')
        .lean();

    let totalCO2 = 0, totalWater = 0, totalFood = 0, totalMeals = 0;

    for (const pickup of deliveredPickups) {
        if (!pickup.surplusId?.foodItems) continue;
        const savings = calculateDeliverySavings(pickup.surplusId.foodItems);
        totalCO2 += savings.co2SavedKg;
        totalWater += savings.waterSavedLiters;
        totalFood += savings.foodRedistributedKg;
        totalMeals += savings.equivalents.mealsEquivalent;
    }

    return {
        totalCO2SavedKg: Math.round(totalCO2 * 100) / 100,
        totalWaterSavedLiters: Math.round(totalWater),
        totalFoodRedistributedKg: Math.round(totalFood * 100) / 100,
        totalMealsProvided: totalMeals,
        totalDeliveries: deliveredPickups.length,
        treesEquivalent: Math.round((totalCO2 / 21) * 10) / 10,
        carKmEquivalent: Math.round(totalCO2 / 0.21),
    };
}

module.exports = { calculateDeliverySavings, calculatePlatformImpact, FOOD_TYPE_FACTORS };
