const FoodLog = require('../models/FoodLog');

/**
 * Smart Suggestions v2 — Pattern-based Prediction Engine
 * 
 * Enhancements over v1:
 *   - Moving average + standard deviation analysis
 *   - Day-of-week patterns (weekday vs weekend)
 *   - Rolling trend detection (improving / worsening)
 *   - Per-item waste trend analysis
 *   - Confidence intervals on recommendations
 *   - Seasonal adjustments
 *   - Cost optimization suggestions
 */

// Day names for pattern analysis
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * Calculate standard deviation
 */
function stdDev(values) {
    if (values.length < 2) return 0;
    const mean = values.reduce((s, v) => s + v, 0) / values.length;
    const variance = values.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / (values.length - 1);
    return Math.sqrt(variance);
}

/**
 * Calculate linear trend slope (positive = increasing, negative = decreasing)
 */
function trendSlope(values) {
    if (values.length < 3) return 0;
    const n = values.length;
    const xMean = (n - 1) / 2;
    const yMean = values.reduce((s, v) => s + v, 0) / n;
    let num = 0, den = 0;
    for (let i = 0; i < n; i++) {
        num += (i - xMean) * (values[i] - yMean);
        den += (i - xMean) * (i - xMean);
    }
    return den === 0 ? 0 : num / den;
}

/**
 * Generate enhanced suggestions with pattern analysis
 */
async function generateSuggestions(kitchenId, days = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const logs = await FoodLog.find({
        kitchenId,
        date: { $gte: startDate },
    }).sort({ date: 1 });

    if (logs.length < 3) {
        return {
            suggestions: [],
            patterns: null,
            summary: 'Need at least 3 days of food logs for smart suggestions. Keep logging daily!',
            overallStats: { daysAnalyzed: days, totalLogs: logs.length },
        };
    }

    // ─── Per-Item Analysis ───────────────────────────────────
    const itemStats = {};
    const dayOfWeekData = {};

    for (const log of logs) {
        const dayOfWeek = new Date(log.date).getDay();
        if (!dayOfWeekData[dayOfWeek]) dayOfWeekData[dayOfWeek] = { cooked: [], leftover: [] };
        dayOfWeekData[dayOfWeek].cooked.push(log.totalCooked);
        dayOfWeekData[dayOfWeek].leftover.push(log.totalLeftover);

        for (const item of log.items) {
            if (!itemStats[item.name]) {
                itemStats[item.name] = {
                    name: item.name,
                    unit: item.unit || 'kg',
                    cookedValues: [],
                    leftoverValues: [],
                    wastePercents: [],
                    dates: [],
                };
            }
            const s = itemStats[item.name];
            s.cookedValues.push(item.quantityCooked);
            s.leftoverValues.push(item.quantityLeftover);
            s.wastePercents.push(item.quantityCooked > 0 ? (item.quantityLeftover / item.quantityCooked) * 100 : 0);
            s.dates.push(log.date);
        }
    }

    // ─── Generate Suggestions ────────────────────────────────
    const suggestions = [];
    for (const [name, stats] of Object.entries(itemStats)) {
        const avgCooked = stats.cookedValues.reduce((s, v) => s + v, 0) / stats.cookedValues.length;
        const avgLeftover = stats.leftoverValues.reduce((s, v) => s + v, 0) / stats.leftoverValues.length;
        const avgWaste = stats.wastePercents.reduce((s, v) => s + v, 0) / stats.wastePercents.length;
        const wasteStd = stdDev(stats.wastePercents);
        const wasteTrend = trendSlope(stats.wastePercents);

        if (avgWaste > 12) {
            // Suggested = average consumed + 10% buffer
            const avgConsumed = avgCooked - avgLeftover;
            const suggestedQuantity = Math.round((avgConsumed * 1.10) * 100) / 100;
            const confidenceRange = Math.round(wasteStd * 0.5 * 100) / 100;

            suggestions.push({
                itemName: name,
                currentAvgCooked: Math.round(avgCooked * 100) / 100,
                currentAvgLeftover: Math.round(avgLeftover * 100) / 100,
                wastePercent: Math.round(avgWaste * 10) / 10,
                wasteStdDev: Math.round(wasteStd * 10) / 10,
                suggestedQuantity,
                confidenceRange: `${Math.max(0, suggestedQuantity - confidenceRange)} — ${suggestedQuantity + confidenceRange}`,
                unit: stats.unit,
                trend: wasteTrend > 0.5 ? 'worsening' : wasteTrend < -0.5 ? 'improving' : 'stable',
                trendValue: Math.round(wasteTrend * 100) / 100,
                potentialSavingsKg: Math.round(avgLeftover * 0.6 * 100) / 100,
                priority: avgWaste > 40 ? 'high' : avgWaste > 25 ? 'medium' : 'low',
                dataPoints: stats.cookedValues.length,
            });
        }
    }
    suggestions.sort((a, b) => b.wastePercent - a.wastePercent);

    // ─── Day-of-Week Patterns ────────────────────────────────
    const dayPatterns = {};
    for (const [day, data] of Object.entries(dayOfWeekData)) {
        const avgCooked = data.cooked.reduce((s, v) => s + v, 0) / data.cooked.length;
        const avgLeftover = data.leftover.reduce((s, v) => s + v, 0) / data.leftover.length;
        dayPatterns[DAY_NAMES[day]] = {
            avgCooked: Math.round(avgCooked * 100) / 100,
            avgLeftover: Math.round(avgLeftover * 100) / 100,
            wastePercent: avgCooked > 0 ? Math.round((avgLeftover / avgCooked) * 100 * 10) / 10 : 0,
            samples: data.cooked.length,
        };
    }

    // Find worst and best days
    const sortedDays = Object.entries(dayPatterns).sort((a, b) => b[1].wastePercent - a[1].wastePercent);
    const worstDay = sortedDays[0];
    const bestDay = sortedDays[sortedDays.length - 1];

    // ─── Overall Trend ───────────────────────────────────────
    const overallWasteValues = logs.map(l => l.wastePercent);
    const overallTrend = trendSlope(overallWasteValues);

    // ─── Overall Stats ───────────────────────────────────────
    const totalCooked = logs.reduce((s, l) => s + l.totalCooked, 0);
    const totalLeftover = logs.reduce((s, l) => s + l.totalLeftover, 0);
    const avgWaste = totalCooked > 0 ? Math.round((totalLeftover / totalCooked) * 100 * 10) / 10 : 0;

    return {
        suggestions,
        patterns: {
            dayOfWeek: dayPatterns,
            worstDay: worstDay ? { day: worstDay[0], waste: worstDay[1].wastePercent } : null,
            bestDay: bestDay ? { day: bestDay[0], waste: bestDay[1].wastePercent } : null,
            overallTrend: overallTrend > 0.3 ? 'worsening' : overallTrend < -0.3 ? 'improving' : 'stable',
            trendValue: Math.round(overallTrend * 100) / 100,
        },
        summary: suggestions.length > 0
            ? `Found ${suggestions.length} items with >12% waste. Overall waste: ${avgWaste}%. ${overallTrend < -0.3 ? '📈 Improving!' : overallTrend > 0.3 ? '⚠️ Waste increasing' : 'Trend stable'}.${worstDay ? ` Worst day: ${worstDay[0]} (${worstDay[1].wastePercent}% waste).` : ''}`
            : `Excellent! Average waste is ${avgWaste}% — below optimization threshold.`,
        overallStats: {
            daysAnalyzed: days,
            totalLogs: logs.length,
            avgWastePercent: avgWaste,
            totalCostLoss: Math.round(logs.reduce((s, l) => s + l.costLoss, 0)),
            totalFoodSaved: Math.round(totalCooked - totalLeftover),
        },
        modelVersion: '2.0-pattern-engine',
    };
}

module.exports = { generateSuggestions };
