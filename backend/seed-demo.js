/**
 * SmartServe Demo Seed Script
 * Creates test users, food logs, surplus listings, and pickups for presentation
 * 
 * Usage: node seed-demo.js
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
dotenv.config();

const User = require('./models/User');
const FoodLog = require('./models/FoodLog');
const SurplusListing = require('./models/SurplusListing');
const Pickup = require('./models/Pickup');
const BiogasPlant = require('./models/BiogasPlant');

const MONGO_URI = process.env.MONGO_URL || process.env.MONGO_URI || 'mongodb://localhost:27017/smartserve';

async function seed() {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // ─── 1. Create Demo Users ────────────────────────────────
    const password = await bcrypt.hash('demo123', 12);

    const kitchenData = [
        {
            name: 'Chef Ramesh Kumar', email: 'kitchen1@demo.com', password, role: 'kitchen',
            organization: 'Taj Banquets Kitchen', phone: '+91 98765 43210',
            address: { street: '12 MG Road, Connaught Place', city: 'New Delhi', state: 'Delhi', pincode: '110001' },
            location: { type: 'Point', coordinates: [77.2167, 28.6328] },
        },
        {
            name: 'Priya Sharma', email: 'kitchen2@demo.com', password, role: 'kitchen',
            organization: 'Annapurna Community Kitchen', phone: '+91 87654 32109',
            address: { street: '45 Brigade Road', city: 'Bangalore', state: 'Karnataka', pincode: '560025' },
            location: { type: 'Point', coordinates: [77.6070, 12.9716] },
        },
    ];

    const ngoData = [
        {
            name: 'Arun Singh', email: 'ngo1@demo.com', password, role: 'ngo',
            organization: 'Feeding India Foundation', phone: '+91 76543 21098',
            address: { street: '78 Nehru Place', city: 'New Delhi', state: 'Delhi', pincode: '110019' },
            location: { type: 'Point', coordinates: [77.2507, 28.5494] },
            capacity: 500,
        },
        {
            name: 'Meera Patel', email: 'ngo2@demo.com', password, role: 'ngo',
            organization: 'Robin Hood Army', phone: '+91 65432 10987',
            address: { street: '23 Koramangala', city: 'Bangalore', state: 'Karnataka', pincode: '560034' },
            location: { type: 'Point', coordinates: [77.6245, 12.9352] },
            capacity: 300,
        },
    ];

    const govData = {
        name: 'District Food Officer', email: 'gov@demo.com', password, role: 'government',
        organization: 'FSSAI - Food Safety Division', phone: '+91 11 2345 6789',
        address: { street: 'FDA Bhawan, ITO', city: 'New Delhi', state: 'Delhi', pincode: '110002' },
        location: { type: 'Point', coordinates: [77.2410, 28.6289] },
    };

    // Upsert users — use insertMany-style direct insert to avoid double-hashing
    // (password is already bcrypt-hashed above; User.create() would trigger pre-save hook again)
    const upsertUser = async (data, label) => {
        const existing = await User.findOne({ email: data.email });
        if (existing) {
            console.log(`  ↩️  ${label} exists: ${data.email}`);
            return existing;
        }
        // Bypass pre-save hook by inserting the raw document directly
        const [inserted] = await User.insertMany([data], { rawResult: false });
        console.log(`  ✅ ${label}: ${data.email}`);
        return inserted;
    };

    const kitchens = [];
    for (const kd of kitchenData) {
        kitchens.push(await upsertUser(kd, 'Kitchen'));
    }

    const ngos = [];
    for (const nd of ngoData) {
        ngos.push(await upsertUser(nd, 'NGO'));
    }

    const govUser = await upsertUser(govData, 'Government');

    console.log('\n📊 Creating food logs...');

    // ─── 2. Create Food Logs (last 14 days) ──────────────────
    const mealTypes = ['breakfast', 'lunch', 'dinner'];
    const foodItems = [
        { name: 'Dal Makhani', costPerUnit: 80 },
        { name: 'Jeera Rice', costPerUnit: 40 },
        { name: 'Butter Naan', costPerUnit: 15 },
        { name: 'Paneer Butter Masala', costPerUnit: 120 },
        { name: 'Mixed Veg', costPerUnit: 60 },
        { name: 'Chicken Biryani', costPerUnit: 150 },
        { name: 'Raita', costPerUnit: 25 },
        { name: 'Gulab Jamun', costPerUnit: 30 },
        { name: 'Roti', costPerUnit: 10 },
        { name: 'Sambar', costPerUnit: 50 },
    ];

    for (const kitchen of kitchens) {
        for (let day = 0; day < 14; day++) {
            for (const meal of mealTypes) {
                const date = new Date();
                date.setDate(date.getDate() - day);
                date.setHours(meal === 'breakfast' ? 8 : meal === 'lunch' ? 13 : 20, 0, 0, 0);

                // Pick 3-5 random items
                const numItems = 3 + Math.floor(Math.random() * 3);
                const shuffled = [...foodItems].sort(() => 0.5 - Math.random());
                const items = shuffled.slice(0, numItems).map(fi => {
                    const cooked = 5 + Math.floor(Math.random() * 30);
                    const wasteRatio = 0.05 + Math.random() * 0.3; // 5-35%
                    const leftover = Math.round(cooked * wasteRatio * 10) / 10;
                    return {
                        name: fi.name,
                        quantityCooked: cooked,
                        quantityLeftover: leftover,
                        unit: 'kg',
                        costPerUnit: fi.costPerUnit,
                    };
                });

                await FoodLog.create({ kitchenId: kitchen._id, date, mealType: meal, items });
            }
        }
        console.log(`  ✅ 42 food logs for ${kitchen.organization}`);
    }

    console.log('\n📦 Creating surplus listings...');

    // ─── 3. Create Surplus Listings (various statuses) ───────
    const surplusData = [
        {
            kitchen: kitchens[0], status: 'listed', safety: 'safe',
            items: [
                { name: 'Dal Makhani', quantity: 8, unit: 'kg', foodType: 'cooked_veg', storageCondition: 'refrigerated' },
                { name: 'Jeera Rice', quantity: 12, unit: 'kg', foodType: 'cooked_veg', storageCondition: 'room_temperature' },
            ],
            label: 'Safe & Fresh — Distribute within 6 hours',
            daysAgo: 0,
        },
        {
            kitchen: kitchens[0], status: 'listed', safety: 'urgent',
            items: [
                { name: 'Paneer Tikka', quantity: 5, unit: 'kg', foodType: 'cooked_veg', storageCondition: 'room_temperature' },
            ],
            label: 'Urgent — Distribute within 2 hours',
            daysAgo: 0,
        },
        {
            kitchen: kitchens[1], status: 'listed', safety: 'safe',
            items: [
                { name: 'Sambar', quantity: 10, unit: 'kg', foodType: 'cooked_veg', storageCondition: 'refrigerated' },
                { name: 'Idli', quantity: 200, unit: 'pieces', foodType: 'cooked_veg', storageCondition: 'room_temperature' },
                { name: 'Coconut Chutney', quantity: 3, unit: 'kg', foodType: 'cooked_veg', storageCondition: 'refrigerated' },
            ],
            label: 'Safe & Fresh — Distribute within 8 hours',
            daysAgo: 0,
        },
        {
            kitchen: kitchens[0], status: 'matched', safety: 'safe', ngo: ngos[0],
            items: [
                { name: 'Butter Chicken', quantity: 6, unit: 'kg', foodType: 'cooked_nonveg', storageCondition: 'refrigerated' },
                { name: 'Naan', quantity: 50, unit: 'pieces', foodType: 'bakery', storageCondition: 'room_temperature' },
            ],
            label: 'Safe & Fresh — Distribute within 6 hours',
            daysAgo: 1,
        },
        {
            kitchen: kitchens[1], status: 'on_the_way', safety: 'safe', ngo: ngos[1],
            items: [
                { name: 'Curd Rice', quantity: 8, unit: 'kg', foodType: 'cooked_veg', storageCondition: 'refrigerated' },
                { name: 'Lemon Rice', quantity: 6, unit: 'kg', foodType: 'cooked_veg', storageCondition: 'room_temperature' },
            ],
            label: 'Safe & Fresh — Distribute within 6 hours',
            daysAgo: 0,
        },
        {
            kitchen: kitchens[0], status: 'delivered', safety: 'safe', ngo: ngos[0],
            items: [
                { name: 'Rajma Chawal', quantity: 15, unit: 'kg', foodType: 'cooked_veg', storageCondition: 'refrigerated' },
                { name: 'Salad', quantity: 5, unit: 'kg', foodType: 'raw_veg', storageCondition: 'refrigerated' },
            ],
            label: 'Safe & Fresh — Delivered successfully',
            daysAgo: 2,
        },
        {
            kitchen: kitchens[0], status: 'delivered', safety: 'safe', ngo: ngos[1],
            items: [
                { name: 'Biryani', quantity: 20, unit: 'kg', foodType: 'cooked_nonveg', storageCondition: 'refrigerated' },
            ],
            label: 'Safe & Fresh — Delivered successfully',
            daysAgo: 3,
        },
        {
            kitchen: kitchens[1], status: 'delivered', safety: 'urgent', ngo: ngos[0],
            items: [
                { name: 'Dosa Batter', quantity: 10, unit: 'kg', foodType: 'cooked_veg', storageCondition: 'refrigerated' },
                { name: 'Upma', quantity: 7, unit: 'kg', foodType: 'cooked_veg', storageCondition: 'room_temperature' },
            ],
            label: 'Urgent — Delivered within deadline',
            daysAgo: 4,
        },
    ];

    for (const sd of surplusData) {
        const createdAt = new Date();
        createdAt.setDate(createdAt.getDate() - sd.daysAgo);

        const items = sd.items.map(i => ({
            ...i,
            timePrepared: new Date(createdAt.getTime() - 2 * 60 * 60 * 1000), // 2 hours before listing
        }));

        const listing = await SurplusListing.create({
            kitchenId: sd.kitchen._id,
            foodItems: items,
            safetyStatus: sd.safety,
            classificationDetails: {
                status: sd.safety,
                label: sd.label,
                destination: sd.safety === 'safe' ? 'Human consumption — NGOs, shelters' : 'Priority distribution — time-sensitive',
                confidence: 85 + Math.floor(Math.random() * 15),
                reason: `Classified based on ${items.length} item(s)`,
            },
            status: sd.status,
            matchedNgoId: sd.ngo?._id || null,
            matchedNgoDistance: sd.ngo ? (2 + Math.random() * 10).toFixed(1) : null,
            createdAt,
        });

        // Create pickup records for matched/delivered orders
        if (['matched', 'on_the_way', 'collected', 'delivered'].includes(sd.status) && sd.ngo) {
            const pickup = await Pickup.create({
                surplusId: listing._id,
                ngoId: sd.ngo._id,
                kitchenId: sd.kitchen._id,
                volunteerName: sd.ngo._id.equals(ngos[0]._id) ? 'Vikram Mehta' : 'Lakshmi Nair',
                volunteerPhone: sd.ngo._id.equals(ngos[0]._id) ? '+91 99887 76655' : '+91 88776 65544',
                status: sd.status === 'matched' ? 'accepted' : sd.status,
                deliveredAt: sd.status === 'delivered' ? new Date(createdAt.getTime() + 3 * 60 * 60 * 1000) : null,
                createdAt,
            });
        }

        console.log(`  ✅ Surplus [${sd.status.toUpperCase()}] — ${items.map(i => i.name).join(', ')}`);
    }

    console.log('\n' + '═'.repeat(60));
    console.log('🎉 DEMO DATA SEEDED SUCCESSFULLY!');
    console.log('═'.repeat(60));

    // ─── Seed Biogas Plants ───────────────────────────────────
    await BiogasPlant.deleteMany({});
    console.log('\n🔥 Seeding Biogas Plants...');

    const biogasPlants = await BiogasPlant.insertMany([
        {
            name: 'Delhi Green Energy Biogas Plant',
            organization: 'Delhi Green Energy Pvt Ltd',
            address: { street: '45 Industrial Area, Okhla Phase 2', city: 'New Delhi', state: 'Delhi', pincode: '110020' },
            location: { type: 'Point', coordinates: [77.2684, 28.5325] },
            phone: '+91 11 2634 5678',
            email: 'contact@delhigreenenergy.com',
            capacityKgPerDay: 2000,
            currentLoadKg: 350,
            isActive: true,
            totalWasteProcessedKg: 15000,
            totalBiogasProducedLiters: 1500000,
        },
        {
            name: 'Bangalore Bio Power Unit',
            organization: 'Karnataka Renewable Solutions',
            address: { street: '12 Peenya Industrial Estate', city: 'Bangalore', state: 'Karnataka', pincode: '560058' },
            location: { type: 'Point', coordinates: [77.5170, 13.0291] },
            phone: '+91 80 2839 1234',
            email: 'info@karnatakarenewable.com',
            capacityKgPerDay: 1500,
            currentLoadKg: 200,
            isActive: true,
            totalWasteProcessedKg: 8000,
            totalBiogasProducedLiters: 800000,
        },
        {
            name: 'Mumbai Waste-to-Energy Hub',
            organization: 'Maharashtra Clean Energy Corp',
            address: { street: '78 MIDC, Andheri East', city: 'Mumbai', state: 'Maharashtra', pincode: '400093' },
            location: { type: 'Point', coordinates: [72.8567, 19.1136] },
            phone: '+91 22 2684 7890',
            email: 'hub@maharashtraclean.com',
            capacityKgPerDay: 3000,
            currentLoadKg: 500,
            isActive: true,
            totalWasteProcessedKg: 25000,
            totalBiogasProducedLiters: 2500000,
        },
    ]);

    console.log(`  ✅ Created ${biogasPlants.length} Biogas Plants`);

    console.log('\n📋 Demo Login Credentials (password: demo123):');
    console.log('   🍳 Kitchen 1: kitchen1@demo.com');
    console.log('   🍳 Kitchen 2: kitchen2@demo.com');
    console.log('   🤝 NGO 1:     ngo1@demo.com');
    console.log('   🤝 NGO 2:     ngo2@demo.com');
    console.log('   🏛️  Government: gov@demo.com');
    console.log('   ⚡ Biogas Plants: 3 registered (Delhi, Bangalore, Mumbai)');
    console.log('\n');

    await mongoose.disconnect();
    process.exit(0);
}

seed().catch(err => {
    console.error('❌ Seed failed:', err);
    process.exit(1);
});
