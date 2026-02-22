/**
 * ML-based Safety Classification Engine v2
 * 
 * Multi-factor weighted scoring model that simulates ML classification:
 *   - Temperature sensitivity scoring (0-1)
 *   - Time decay curves (exponential, not linear)
 *   - Storage condition multipliers
 *   - Humidity/season factors
 *   - Confidence scores on each classification
 *   - Probability distribution across 4 categories
 *   
 * Output labels:
 *   safe      → "Safe & Fresh"       → Human NGO
 *   urgent    → "Limited Shelf Life"  → Urgent same-day NGO
 *   unsafe    → "Unsafe for Humans"   → Animal Shelter
 *   spoiled   → "Not Salvageable"     → Compost
 */

// ─── Feature weights (simulating learned parameters) ─────────────────
const WEIGHTS = {
    timeDecay: 0.35,
    foodTypeRisk: 0.25,
    storageQuality: 0.20,
    environmentalFactor: 0.10,
    quantityFactor: 0.05,
    handlingBonus: 0.05,
};

// ─── Food type base risk scores (0 = safe, 1 = risky) ───────────────
const FOOD_RISK_SCORES = {
    cooked_veg: { risk: 0.3, baseHalfLife: 8, tempSensitivity: 0.6 },
    cooked_nonveg: { risk: 0.7, baseHalfLife: 4, tempSensitivity: 0.9 },
    cooked_rice: { risk: 0.5, baseHalfLife: 6, tempSensitivity: 0.7 },
    cooked_dal: { risk: 0.25, baseHalfLife: 10, tempSensitivity: 0.5 },
    raw_veg: { risk: 0.15, baseHalfLife: 48, tempSensitivity: 0.3 },
    raw_nonveg: { risk: 0.8, baseHalfLife: 3, tempSensitivity: 0.95 },
    dairy: { risk: 0.6, baseHalfLife: 6, tempSensitivity: 0.85 },
    bakery: { risk: 0.2, baseHalfLife: 24, tempSensitivity: 0.3 },
    fruits: { risk: 0.15, baseHalfLife: 36, tempSensitivity: 0.35 },
    beverages: { risk: 0.25, baseHalfLife: 12, tempSensitivity: 0.4 },
    other: { risk: 0.5, baseHalfLife: 6, tempSensitivity: 0.6 },
};

// ─── Storage condition multipliers ───────────────────────────────────
const STORAGE_MULTIPLIERS = {
    frozen: { shelfLifeMultiplier: 15.0, qualityScore: 0.95 },
    refrigerated: { shelfLifeMultiplier: 3.0, qualityScore: 0.85 },
    hot_held: { shelfLifeMultiplier: 0.8, qualityScore: 0.60 },
    room_temperature: { shelfLifeMultiplier: 1.0, qualityScore: 0.30 },
};

const DESTINATIONS = {
    safe: 'human_ngo',
    urgent: 'urgent_same_day',
    unsafe: 'biogas_plant',
    spoiled: 'biogas_plant',
};

const LABELS = {
    safe: 'Safe & Fresh',
    urgent: 'Limited Shelf Life — Urgent Same-Day',
    unsafe: 'Unsafe for Humans — Redirect to Biogas Plant',
    spoiled: 'Not Salvageable — Redirect to Biogas Plant',
};

/**
 * Exponential time decay function
 * Returns a safety score from 1.0 (fresh) to 0.0 (spoiled)
 */
function timeDecayScore(hoursElapsed, halfLifeHours) {
    return Math.exp(-0.693 * hoursElapsed / halfLifeHours);
}

/**
 * Sigmoid function for smooth classification boundaries
 */
function sigmoid(x) {
    return 1 / (1 + Math.exp(-x));
}

/**
 * Get current season factor (Indian climate)
 * Summer months = higher risk, Winter = lower risk
 */
function getSeasonalFactor() {
    const month = new Date().getMonth(); // 0-11
    if (month >= 3 && month <= 5) return 1.3;    // Summer: April-June (hot)
    if (month >= 6 && month <= 8) return 1.2;     // Monsoon: July-Sep (humid)
    if (month >= 9 && month <= 10) return 1.0;    // Autumn: Oct-Nov
    return 0.85;                                   // Winter: Dec-March (safer)
}

/**
 * Calculate probability distribution across safety categories
 */
function calculateProbabilities(safetyScore) {
    const raw = {
        safe: sigmoid((safetyScore - 0.75) * 12),
        urgent: sigmoid((safetyScore - 0.50) * 10) - sigmoid((safetyScore - 0.75) * 10),
        unsafe: sigmoid((safetyScore - 0.25) * 10) - sigmoid((safetyScore - 0.50) * 10),
        spoiled: 1 - sigmoid((safetyScore - 0.25) * 12),
    };

    // Normalize
    const total = Object.values(raw).reduce((s, v) => s + Math.max(0, v), 0);
    return {
        safe: Math.round(Math.max(0, raw.safe / total) * 100),
        urgent: Math.round(Math.max(0, raw.urgent / total) * 100),
        unsafe: Math.round(Math.max(0, raw.unsafe / total) * 100),
        spoiled: Math.round(Math.max(0, raw.spoiled / total) * 100),
    };
}

/**
 * Classify a single food item using multi-factor scoring
 */
function classifyItem(foodType, timePrepared, storageCondition, options = {}) {
    const foodProfile = FOOD_RISK_SCORES[foodType] || FOOD_RISK_SCORES.other;
    const storage = STORAGE_MULTIPLIERS[storageCondition] || STORAGE_MULTIPLIERS.room_temperature;

    const hoursElapsed = (Date.now() - new Date(timePrepared).getTime()) / (1000 * 60 * 60);
    const effectiveHalfLife = foodProfile.baseHalfLife * storage.shelfLifeMultiplier;

    // ─── Factor 1: Time Decay (exponential) ──────────────────
    const timeScore = timeDecayScore(hoursElapsed, effectiveHalfLife);

    // ─── Factor 2: Food Type Risk (inverse) ──────────────────
    const foodScore = 1 - foodProfile.risk;

    // ─── Factor 3: Storage Quality ───────────────────────────
    const storageScore = storage.qualityScore;

    // ─── Factor 4: Environmental (season + time of day) ──────
    const seasonFactor = getSeasonalFactor();
    const envScore = 1 / seasonFactor; // Higher risk = lower score

    // ─── Factor 5: Quantity (larger quantities spoil faster) ─
    const quantity = options.quantity || 1;
    const quantityScore = quantity > 50 ? 0.7 : quantity > 20 ? 0.85 : 1.0;

    // ─── Factor 6: Handling bonus ────────────────────────────
    const handlingScore = options.properlySealed ? 1.0 : 0.7;

    // ─── Weighted composite score ────────────────────────────
    const safetyScore = (
        WEIGHTS.timeDecay * timeScore +
        WEIGHTS.foodTypeRisk * foodScore +
        WEIGHTS.storageQuality * storageScore +
        WEIGHTS.environmentalFactor * envScore +
        WEIGHTS.quantityFactor * quantityScore +
        WEIGHTS.handlingBonus * handlingScore
    );

    // ─── Classification with confidence ──────────────────────
    let status;
    if (safetyScore >= 0.72) status = 'safe';
    else if (safetyScore >= 0.50) status = 'urgent';
    else if (safetyScore >= 0.28) status = 'unsafe';
    else status = 'spoiled';

    const probabilities = calculateProbabilities(safetyScore);
    const confidence = Math.max(...Object.values(probabilities));

    return {
        status,
        label: LABELS[status],
        destination: DESTINATIONS[status],
        hoursElapsed: Math.round(hoursElapsed * 10) / 10,
        safetyScore: Math.round(safetyScore * 1000) / 1000,
        confidence: confidence,
        probabilities,
        factors: {
            timeDecay: Math.round(timeScore * 100) / 100,
            foodTypeRisk: Math.round(foodScore * 100) / 100,
            storageQuality: Math.round(storageScore * 100) / 100,
            environmental: Math.round(envScore * 100) / 100,
            effectiveHalfLifeHours: Math.round(effectiveHalfLife * 10) / 10,
        },
        reason: `${foodType} stored at ${storageCondition} for ${Math.round(hoursElapsed)}h | Score: ${(safetyScore * 100).toFixed(1)}% | Confidence: ${confidence}%`,
    };
}

/**
 * Classify an entire surplus listing (uses worst item)
 */
function classifySurplus(foodItems) {
    const statusPriority = { spoiled: 0, unsafe: 1, urgent: 2, safe: 3 };
    let worstStatus = 'safe';
    let worstClassification = null;
    const itemResults = [];

    for (const item of foodItems) {
        const result = classifyItem(
            item.foodType,
            item.timePrepared,
            item.storageCondition,
            { quantity: item.quantity, properlySealed: item.properlySealed }
        );
        itemResults.push({ ...result, itemName: item.name || item.foodType });

        if (statusPriority[result.status] < statusPriority[worstStatus]) {
            worstStatus = result.status;
            worstClassification = result;
        }
    }

    const overall = worstClassification || {
        status: 'urgent',
        label: 'Unknown — No Items',
        destination: DESTINATIONS.urgent,
        hoursElapsed: 0,
        safetyScore: 0.5,
        confidence: 0,
        probabilities: { safe: 0, urgent: 100, unsafe: 0, spoiled: 0 },
        reason: 'No items to classify',
    };

    return {
        ...overall,
        itemResults, // Individual item classifications
        modelVersion: '2.0-weighted-scoring',
    };
}

module.exports = { classifyItem, classifySurplus, SAFETY_RULES: FOOD_RISK_SCORES, LABELS, DESTINATIONS };
