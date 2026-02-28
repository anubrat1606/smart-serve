/**
 * Enhanced Carbon Calculator Service
 * Implements Requirements 5.1-5.5 for AI Analytics & ESG Reporting
 * 
 * Uses food-type-specific emission factors from FAO/UNEP standards
 * Provides accurate CO₂e calculations for waste tracking and ESG reporting
 */

const EmissionFactor = require('../models/EmissionFactor');
const FoodLog = require('../models/FoodLog');

// Default emission factor (Requirement 5.4)
const DEFAULT_EMISSION_FACTOR = 2.53; // kg CO₂e per kg

// Legacy constants for backward compatibility
const CO2_PER_KG_FOOD_WASTE = 2.53;
const METHANE_FACTOR = 0.9;
const TRANSPORT_EMISSION_PER_KM = 0.21;
const AVG_DELIVERY_DISTANCE_KM = 5;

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
 * CarbonCalculator Service Class
 * Implements enhanced carbon impact calculation with database-backed emission factors
 */
class CarbonCalculator {
    /**
     * Get emission factor for a food type
     * Requirement 5.1: Use food-type-specific Emission_Factor values
     * Requirement 5.4: Use default factor of 2.53 when specific factor not found
     * 
     * @param {string} foodType - The type of food
     * @param {string} region - Optional region for regional factors (default: 'global')
     * @returns {Promise<Object>} Emission factor details
     */
    async getEmissionFactor(foodType, region = 'global') {
        try {
            // Normalize food type for matching
            const normalizedType = foodType.toLowerCase().trim();
            
            // Query for specific emission factor
            // Requirement 5.7: Apply new factors to future calculations only
            const emissionFactor = await EmissionFactor.findOne({
                foodType: normalizedType,
                region: { $in: [region, 'global'] },
                validFrom: { $lte: new Date() },
                $or: [
                    { validUntil: null },
                    { validUntil: { $gte: new Date() } }
                ]
            }).sort({ region: region === 'global' ? 1 : -1, validFrom: -1 });

            if (emissionFactor) {
                return {
                    factor: emissionFactor.factor,
                    unit: emissionFactor.unit,
                    source: emissionFactor.source,
                    lastUpdated: emissionFactor.updatedAt
                };
            }

            // Fallback to default factor (Requirement 5.4)
            return {
                factor: DEFAULT_EMISSION_FACTOR,
                unit: 'kg_co2e_per_kg',
                source: 'Default FAO/UNEP average',
                lastUpdated: new Date()
            };
        } catch (error) {
            console.error('Error fetching emission factor:', error);
            // Return default on error
            return {
                factor: DEFAULT_EMISSION_FACTOR,
                unit: 'kg_co2e_per_kg',
                source: 'Default FAO/UNEP average',
                lastUpdated: new Date()
            };
        }
    }

    /**
     * Calculate CO₂e emissions for food waste
     * Requirement 5.2: Compute CO₂e impact as waste_kg × Emission_Factor
     * 
     * @param {string} foodType - The type of food
     * @param {number} wasteKg - Amount of waste in kilograms
     * @param {string} region - Optional region for regional factors
     * @returns {Promise<Object>} Emission calculation results
     */
    async calculateEmissions(foodType, wasteKg, region = 'global') {
        if (typeof wasteKg !== 'number' || wasteKg < 0) {
            throw new Error('wasteKg must be a non-negative number');
        }

        if (!foodType || typeof foodType !== 'string') {
            throw new Error('foodType must be a non-empty string');
        }

        // Get emission factor for this food type
        const emissionFactorData = await this.getEmissionFactor(foodType, region);

        // Calculate CO₂e (Requirement 5.2)
        const co2eKg = wasteKg * emissionFactorData.factor;

        return {
            co2eKg: Math.round(co2eKg * 100) / 100, // Round to 2 decimal places
            emissionFactor: emissionFactorData.factor,
            source: emissionFactorData.source,
            calculatedAt: new Date()
        };
    }

    /**
     * Aggregate emissions by filters
     * Requirement 5.5: Aggregate carbon impact by kitchen, region, and time period
     * 
     * @param {Object} filters - Query filters
     * @param {string} filters.kitchenId - Optional kitchen ID
     * @param {string} filters.region - Optional region
     * @param {Date} filters.startDate - Start date for aggregation
     * @param {Date} filters.endDate - End date for aggregation
     * @returns {Promise<Object>} Aggregated emissions data
     */
    async aggregateEmissions(filters = {}) {
        const { kitchenId, region, startDate, endDate } = filters;

        // Build query
        const query = {};
        
        if (kitchenId) {
            query.kitchenId = kitchenId;
        }

        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) query.createdAt.$gte = new Date(startDate);
            if (endDate) query.createdAt.$lte = new Date(endDate);
        }

        try {
            // Aggregate carbon impact from food logs
            const foodLogs = await FoodLog.find(query).lean();

            let totalCo2e = 0;
            const breakdown = {};

            for (const log of foodLogs) {
                // Use stored carbonImpact if available, otherwise calculate
                let co2e = log.carbonImpact || 0;
                
                if (!co2e && log.items && log.items.length > 0) {
                    // Calculate for each item
                    for (const item of log.items) {
                        const itemEmissions = await this.calculateEmissions(
                            item.name,
                            item.quantityLeftover,
                            region
                        );
                        co2e += itemEmissions.co2eKg;
                    }
                }

                totalCo2e += co2e;

                // Build breakdown by food type
                if (log.items) {
                    for (const item of log.items) {
                        const category = item.name.toLowerCase();
                        if (!breakdown[category]) {
                            breakdown[category] = 0;
                        }
                        breakdown[category] += (log.carbonImpact || 0) / log.items.length;
                    }
                }
            }

            // Convert breakdown to array format
            const breakdownArray = Object.entries(breakdown).map(([category, co2e]) => ({
                category,
                co2e: Math.round(co2e * 100) / 100
            }));

            return {
                totalCo2e: Math.round(totalCo2e * 100) / 100,
                breakdown: breakdownArray,
                period: {
                    startDate: startDate || foodLogs[0]?.createdAt,
                    endDate: endDate || new Date()
                },
                recordCount: foodLogs.length
            };
        } catch (error) {
            console.error('Error aggregating emissions:', error);
            throw error;
        }
    }

    /**
     * Calculate carbon impact for a FoodLog entry
     * Used during FoodLog creation to auto-calculate CO₂e
     * 
     * @param {Object} foodLog - FoodLog document
     * @returns {Promise<Object>} Carbon impact data
     */
    async calculateFoodLogImpact(foodLog) {
        if (!foodLog.items || foodLog.items.length === 0) {
            return {
                carbonImpact: 0,
                emissionFactor: DEFAULT_EMISSION_FACTOR
            };
        }

        let totalCo2e = 0;
        let weightedFactorSum = 0;
        let totalWeight = 0;

        for (const item of foodLog.items) {
            const emissions = await this.calculateEmissions(
                item.name,
                item.quantityLeftover
            );
            
            totalCo2e += emissions.co2eKg;
            weightedFactorSum += emissions.emissionFactor * item.quantityLeftover;
            totalWeight += item.quantityLeftover;
        }

        // Calculate weighted average emission factor
        const avgEmissionFactor = totalWeight > 0 
            ? weightedFactorSum / totalWeight 
            : DEFAULT_EMISSION_FACTOR;

        return {
            carbonImpact: Math.round(totalCo2e * 100) / 100,
            emissionFactor: Math.round(avgEmissionFactor * 100) / 100
        };
    }
}

// Legacy functions for backward compatibility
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
            treesEquivalent: Math.round((netCO2Saved / 21) * 10) / 10,
            carKmEquivalent: Math.round(netCO2Saved / 0.21),
            mealsEquivalent: Math.round(totalWeight * 2.5),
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

// Export both new class and legacy functions
module.exports = {
    CarbonCalculator,
    calculateDeliverySavings,
    calculatePlatformImpact,
    FOOD_TYPE_FACTORS,
    DEFAULT_EMISSION_FACTOR
};
