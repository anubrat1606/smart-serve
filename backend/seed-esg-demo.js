/**
 * SmartServe ESG Demo Seed Script
 * Seeds rich food log and pickup data so the ESG dashboard shows meaningful metrics.
 *
 * Usage: node seed-esg-demo.js
 *
 * What it does:
 *  - Finds existing kitchen and NGO users in the DB
 *  - Creates 90 days of food logs per kitchen (breakfast/lunch/dinner)
 *  - Creates surplus listings + delivered pickups linked to NGOs
 *  - All data is idempotent — safe to re-run (clears old ESG seed data first)
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const User = require('./models/User');
const FoodLog = require('./models/FoodLog');
const SurplusListing = require('./models/SurplusListing');
const Pickup = require('./models/Pickup');

const MONGO_URI = process.env.MONGO_URL || process.env.MONGO_URI || 'mongodb://localhost:27017/smartserve';

// ── helpers ──────────────────────────────────────────────────────────────────

const rand = (min, max) => Math.round((min + Math.random() * (max - min)) * 10) / 10;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const FOOD_ITEMS = [
    { name: 'Dal Makhani',          costPerUnit: 80  },
    { name: 'Jeera Rice',           costPerUnit: 40  },
    { name: 'Butter Naan',          costPerUnit: 15  },
    { name: 'Paneer Butter Masala', costPerUnit: 120 },
    { name: 'Mixed Veg',            costPerUnit: 60  },
    { name: 'Chicken Biryani',      costPerUnit: 150 },
    { name: 'Raita',                costPerUnit: 25  },
    { name: 'Gulab Jamun',          costPerUnit: 30  },
    { name: 'Roti',                 costPerUnit: 10  },
    { name: 'Sambar',               costPerUnit: 50  },
    { name: 'Idli',                 costPerUnit: 20  },
    { name: 'Upma',                 costPerUnit: 35  },
    { name: 'Curd Rice',            costPerUnit: 30  },
    { name: 'Rajma Chawal',         costPerUnit: 70  },
    { name: 'Aloo Gobi',            costPerUnit: 55  },
];

const SURPLUS_FOOD_TYPES = ['cooked_veg', 'cooked_nonveg', 'dairy', 'bakery'];
const STORAGE_CONDITIONS = ['refrigerated', 'room_temperature', 'hot_held'];

// Build food log items (3-5 items, totals computed by pre-save hook)
function buildItems(count = 4) {
    const shuffled = [...FOOD_ITEMS].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count).map(fi => {
        const quantityCooked = rand(8, 40);
        const wasteRatio = 0.05 + Math.random() * 0.25; // 5-30%
        const quantityLeftover = Math.round(quantityCooked * wasteRatio * 10) / 10;
        return {
            name: fi.name,
            quantityCooked,
            quantityLeftover,
            unit: 'kg',
            costPerUnit: fi.costPerUnit,
        };
    });
}

// Build surplus listing food items
function buildSurplusItems(count = 2) {
    const shuffled = [...FOOD_ITEMS].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count).map(fi => ({
        name: fi.name,
        quantity: rand(4, 20),
        unit: 'kg',
        foodType: pick(SURPLUS_FOOD_TYPES),
        timePrepared: new Date(Date.now() - 2 * 60 * 60 * 1000),
        storageCondition: pick(STORAGE_CONDITIONS),
    }));
}

// ── main ─────────────────────────────────────────────────────────────────────

async function seed() {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // ── 1. Load existing users ────────────────────────────────────────────────
    const kitchens = await User.find({ role: 'kitchen' }).select('_id organization').lean();
    const ngos     = await User.find({ role: 'ngo'     }).select('_id organization address').lean();

    if (kitchens.length === 0) {
        console.error('❌ No kitchen users found. Run seed-demo.js first.');
        process.exit(1);
    }
    if (ngos.length === 0) {
        console.error('❌ No NGO users found. Run seed-demo.js first.');
        process.exit(1);
    }

    console.log(`📋 Found ${kitchens.length} kitchens and ${ngos.length} NGOs`);

    // ── 2. Clear previous ESG seed data ──────────────────────────────────────
    console.log('\n🗑️  Clearing old food logs, surplus listings, and pickups...');
    await FoodLog.deleteMany({ kitchenId: { $in: kitchens.map(k => k._id) } });
    await SurplusListing.deleteMany({ kitchenId: { $in: kitchens.map(k => k._id) } });
    await Pickup.deleteMany({ kitchenId: { $in: kitchens.map(k => k._id) } });
    console.log('   ✅ Cleared');

    // ── 3. Create food logs (90 days × 3 meals × each kitchen) ───────────────
    console.log('\n📊 Creating food logs (90 days per kitchen)...');

    const DAYS = 90;
    const MEAL_HOURS = { breakfast: 8, lunch: 13, dinner: 20 };

    // Use a subset of kitchens for speed — all of them if ≤ 10, else first 10
    const activeKitchens = kitchens.slice(0, Math.min(kitchens.length, 10));

    for (const kitchen of activeKitchens) {
        const logs = [];
        for (let d = 0; d < DAYS; d++) {
            for (const [mealType, hour] of Object.entries(MEAL_HOURS)) {
                const date = new Date();
                date.setDate(date.getDate() - d);
                date.setHours(hour, 0, 0, 0);

                const items = buildItems(3 + Math.floor(Math.random() * 3));
                const totalCooked   = items.reduce((s, i) => s + i.quantityCooked, 0);
                const totalLeftover = items.reduce((s, i) => s + i.quantityLeftover, 0);
                const wastePercentage = totalCooked > 0 ? (totalLeftover / totalCooked) * 100 : 0;
                const carbonImpact  = Math.round(totalLeftover * 2.53 * 100) / 100;

                logs.push({
                    kitchenId: kitchen._id,
                    date,
                    mealType,
                    mealPeriod: mealType,
                    items,
                    totalCooked:    Math.round(totalCooked   * 10) / 10,
                    totalLeftover:  Math.round(totalLeftover * 10) / 10,
                    wastePercent:   Math.round(wastePercentage * 100) / 100,
                    wastePercentage: Math.round(wastePercentage * 100) / 100,
                    carbonImpact,
                    emissionFactor: 2.53,
                    flaggedForReview: wastePercentage > 30,
                    anomalyDetected: false,
                    createdAt: date,
                    updatedAt: date,
                });
            }
        }

        // insertMany bypasses pre-save hooks (totals already computed above)
        await FoodLog.insertMany(logs, { ordered: false });
        console.log(`   ✅ ${logs.length} logs for ${kitchen.organization}`);
    }

    // ── 4. Create surplus listings + delivered pickups ────────────────────────
    console.log('\n📦 Creating surplus listings and delivered pickups...');

    // Generate ~5 delivered pickups per active kitchen over the last 90 days
    let totalPickups = 0;

    for (const kitchen of activeKitchens) {
        for (let i = 0; i < 5; i++) {
            const daysAgo = Math.floor(Math.random() * 85) + 1;
            const createdAt = new Date();
            createdAt.setDate(createdAt.getDate() - daysAgo);
            createdAt.setHours(14, 0, 0, 0);

            const ngo = ngos[Math.floor(Math.random() * ngos.length)];
            const foodItems = buildSurplusItems(2 + Math.floor(Math.random() * 2));

            const listing = await SurplusListing.create({
                kitchenId: kitchen._id,
                foodItems,
                safetyStatus: 'safe',
                classificationDetails: {
                    label: 'Safe & Fresh — Delivered successfully',
                    reason: 'Classified based on food items',
                    destination: 'Human consumption — NGOs, shelters',
                },
                status: 'delivered',
                matchedNgoId: ngo._id,
                matchedNgoDistance: rand(1, 12),
                createdAt,
            });

            const deliveredAt = new Date(createdAt.getTime() + 3 * 60 * 60 * 1000);

            await Pickup.create({
                surplusId: listing._id,
                ngoId: ngo._id,
                kitchenId: kitchen._id,
                volunteerName: 'Demo Volunteer',
                volunteerPhone: '+91 99999 00000',
                status: 'delivered',
                deliveredAt,
                createdAt,
            });

            totalPickups++;
        }
    }

    console.log(`   ✅ ${totalPickups} delivered pickups created`);

    // ── 5. Summary ────────────────────────────────────────────────────────────
    const logCount     = await FoodLog.countDocuments({ kitchenId: { $in: activeKitchens.map(k => k._id) } });
    const pickupCount  = await Pickup.countDocuments({ kitchenId: { $in: activeKitchens.map(k => k._id) }, status: 'delivered' });

    console.log('\n' + '═'.repeat(60));
    console.log('🎉 ESG DEMO DATA SEEDED SUCCESSFULLY!');
    console.log('═'.repeat(60));
    console.log(`   📊 Food logs:        ${logCount}`);
    console.log(`   🚚 Delivered pickups: ${pickupCount}`);
    console.log(`   🍳 Active kitchens:   ${activeKitchens.length}`);
    console.log(`   🤝 NGOs available:    ${ngos.length}`);
    console.log('\n   ➡️  Log in as gov@demo.com / demo123 and visit the ESG Dashboard');
    console.log('');

    await mongoose.disconnect();
    process.exit(0);
}

seed().catch(err => {
    console.error('❌ ESG seed failed:', err);
    process.exit(1);
});
