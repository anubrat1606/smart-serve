/**
 * Seed Demo Data API Route
 * Allows seeding demo data via API call for easy production setup
 */

const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');

// Import seeding functions
const mongoose = require('mongoose');
const FoodLog = require('../models/FoodLog');
const Pickup = require('../models/Pickup');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const SurplusListing = require('../models/SurplusListing');

// Demo data configuration
const REGIONS = ['Maharashtra', 'Delhi', 'Karnataka', 'Tamil Nadu', 'Gujarat'];
const INSTITUTION_TYPES = ['University', 'Hospital', 'Corporate', 'Hotel', 'School'];
const FOOD_CATEGORIES = [
    { name: 'Rice', emissionFactor: 2.7 },
    { name: 'Wheat Bread', emissionFactor: 1.2 },
    { name: 'Vegetables', emissionFactor: 0.4 },
    { name: 'Chicken', emissionFactor: 6.9 },
    { name: 'Dal', emissionFactor: 0.9 },
    { name: 'Paneer', emissionFactor: 8.5 },
    { name: 'Fish', emissionFactor: 5.1 },
    { name: 'Fruits', emissionFactor: 0.5 }
];

function randomDate(daysAgo) {
    const date = new Date();
    date.setDate(date.getDate() - Math.floor(Math.random() * daysAgo));
    return date;
}

function randomBetween(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * @route   POST /api/seed/demo-data
 * @desc    Seed demo data for ESG dashboard
 * @access  Admin only
 */
router.post('/demo-data', protect, authorize('admin', 'government'), async (req, res) => {
    try {
        console.log('🌱 Starting demo data seeding via API...');
        
        const results = {
            kitchens: 0,
            ngos: 0,
            foodLogs: 0,
            surplusListings: 0,
            pickups: 0,
            auditLogs: 0
        };

        // Create kitchens
        const kitchens = [];
        for (let i = 0; i < 50; i++) {
            const region = REGIONS[i % REGIONS.length];
            const institutionType = INSTITUTION_TYPES[i % INSTITUTION_TYPES.length];
            
            kitchens.push({
                name: `${institutionType} Kitchen ${i + 1}`,
                email: `kitchen${i + 1}@demo.com`,
                password: 'demo123',
                role: 'kitchen',
                organization: `${region} ${institutionType} ${i + 1}`,
                address: {
                    street: `${randomBetween(1, 999)} Main Street`,
                    city: region === 'Maharashtra' ? 'Mumbai' : region === 'Delhi' ? 'New Delhi' : region === 'Karnataka' ? 'Bangalore' : region === 'Tamil Nadu' ? 'Chennai' : 'Ahmedabad',
                    state: region,
                    zipCode: `${randomBetween(100000, 999999)}`
                },
                location: {
                    type: 'Point',
                    coordinates: [72.8777 + (Math.random() - 0.5) * 2, 19.0760 + (Math.random() - 0.5) * 2]
                }
            });
        }
        
        await User.deleteMany({ role: 'kitchen', email: /kitchen.*@demo\.com/ });
        const createdKitchens = await User.insertMany(kitchens);
        results.kitchens = createdKitchens.length;

        // Create NGOs
        const ngos = [];
        for (let i = 0; i < 25; i++) {
            const region = REGIONS[i % REGIONS.length];
            ngos.push({
                name: `${region} Food Relief NGO ${i + 1}`,
                email: `ngo${i + 1}@demo.com`,
                password: 'demo123',
                role: 'ngo',
                organization: `${region} Relief Organization ${i + 1}`,
                address: {
                    street: `${randomBetween(1, 999)} Relief Road`,
                    city: region === 'Maharashtra' ? 'Mumbai' : region === 'Delhi' ? 'New Delhi' : region === 'Karnataka' ? 'Bangalore' : region === 'Tamil Nadu' ? 'Chennai' : 'Ahmedabad',
                    state: region,
                    zipCode: `${randomBetween(100000, 999999)}`
                },
                location: {
                    type: 'Point',
                    coordinates: [72.8777 + (Math.random() - 0.5) * 2, 19.0760 + (Math.random() - 0.5) * 2]
                }
            });
        }
        
        await User.deleteMany({ role: 'ngo', email: /ngo.*@demo\.com/ });
        const createdNGOs = await User.insertMany(ngos);
        results.ngos = createdNGOs.length;

        // Create food logs
        const foodLogs = [];
        for (let i = 0; i < 500; i++) {
            const kitchen = createdKitchens[i % createdKitchens.length];
            const date = randomDate(90);
            
            const numItems = randomBetween(4, 8);
            const items = [];
            let totalPrepared = 0;
            let totalLeftover = 0;
            let carbonImpact = 0;
            
            for (let j = 0; j < numItems; j++) {
                const food = FOOD_CATEGORIES[j % FOOD_CATEGORIES.length];
                const prepared = randomBetween(20, 100);
                const leftoverPercent = randomBetween(5, 25) / 100;
                const leftover = Math.floor(prepared * leftoverPercent);
                
                totalPrepared += prepared;
                totalLeftover += leftover;
                carbonImpact += leftover * food.emissionFactor;
                
                items.push({
                    name: food.name,
                    quantityCooked: prepared,
                    quantityLeftover: leftover,
                    unit: 'kg'
                });
            }
            
            const wastePercentage = (totalLeftover / totalPrepared) * 100;
            
            foodLogs.push({
                kitchenId: kitchen._id,
                date: date,
                mealType: ['breakfast', 'lunch', 'dinner'][i % 3],
                items: items,
                totalCooked: totalPrepared,
                totalLeftover: totalLeftover,
                wastePercentage: Math.round(wastePercentage * 100) / 100,
                carbonImpact: Math.round(carbonImpact * 100) / 100,
                emissionFactor: Math.round((carbonImpact / totalLeftover) * 100) / 100,
                flaggedForReview: wastePercentage > 20,
                createdAt: date,
                updatedAt: date
            });
        }
        
        await FoodLog.deleteMany({ kitchenId: { $in: createdKitchens.map(k => k._id) } });
        const createdFoodLogs = await FoodLog.insertMany(foodLogs);
        results.foodLogs = createdFoodLogs.length;

        // Create surplus listings and pickups
        const surplusListings = [];
        const logsWithSurplus = createdFoodLogs.slice(0, Math.floor(createdFoodLogs.length * 0.6));
        
        for (const log of logsWithSurplus) {
            const kitchen = createdKitchens.find(k => k._id.toString() === log.kitchenId.toString());
            
            const foodItems = log.items.map(item => ({
                name: item.name,
                quantity: item.quantityLeftover,
                unit: item.unit,
                foodType: item.name.toLowerCase().includes('chicken') || item.name.toLowerCase().includes('fish') ? 'cooked_nonveg' : 'cooked_veg',
                timePrepared: log.date,
                storageCondition: 'refrigerated'
            }));
            
            surplusListings.push({
                kitchenId: log.kitchenId,
                foodItems: foodItems,
                safetyStatus: 'safe',
                status: 'listed',
                expiresAt: new Date(log.date.getTime() + 6 * 60 * 60 * 1000),
                createdAt: log.date,
                updatedAt: log.date
            });
        }
        
        await SurplusListing.deleteMany({ kitchenId: { $in: createdKitchens.map(k => k._id) } });
        const createdSurplus = await SurplusListing.insertMany(surplusListings);
        results.surplusListings = createdSurplus.length;

        // Create pickups
        const pickups = [];
        const surplusWithPickups = createdSurplus.slice(0, Math.floor(createdSurplus.length * 0.8));
        
        for (const surplus of surplusWithPickups) {
            const ngo = createdNGOs[Math.floor(Math.random() * createdNGOs.length)];
            
            pickups.push({
                surplusId: surplus._id,
                kitchenId: surplus.kitchenId,
                ngoId: ngo._id,
                volunteerName: `Volunteer ${Math.floor(Math.random() * 100)}`,
                volunteerPhone: `+91${randomBetween(7000000000, 9999999999)}`,
                status: ['accepted', 'on_the_way', 'collected', 'delivered'][Math.floor(Math.random() * 4)],
                deliveredAt: new Date(surplus.createdAt.getTime() + 4 * 60 * 60 * 1000),
                createdAt: surplus.createdAt,
                updatedAt: surplus.createdAt
            });
        }
        
        await Pickup.deleteMany({ kitchenId: { $in: createdKitchens.map(k => k._id) } });
        const createdPickups = await Pickup.insertMany(pickups);
        results.pickups = createdPickups.length;

        // Create audit logs
        const auditLogs = [];
        const actions = ['create', 'update', 'delete', 'export'];
        const entityTypes = ['FoodLog', 'Pickup', 'User', 'ESGReport', 'SurplusListing'];
        
        for (let i = 0; i < 250; i++) {
            const kitchen = createdKitchens[i % createdKitchens.length];
            const date = randomDate(90);
            
            auditLogs.push({
                userId: kitchen._id,
                userRole: 'kitchen',
                action: actions[i % actions.length],
                entityType: entityTypes[i % entityTypes.length],
                entityId: new mongoose.Types.ObjectId(),
                changes: {
                    before: { status: 'pending' },
                    after: { status: 'completed' }
                },
                metadata: {
                    ipAddress: `192.168.${randomBetween(1, 255)}.${randomBetween(1, 255)}`,
                    userAgent: 'Mozilla/5.0 (Demo Data)',
                    apiEndpoint: '/api/foodlogs',
                    requestId: `req-${Date.now()}-${i}`
                },
                timestamp: date
            });
        }
        
        await AuditLog.deleteMany({ userId: { $in: createdKitchens.map(k => k._id) } });
        const createdAuditLogs = await AuditLog.insertMany(auditLogs);
        results.auditLogs = createdAuditLogs.length;

        console.log('✅ Demo data seeding completed!');
        
        res.json({
            success: true,
            message: 'Demo data seeded successfully!',
            data: results
        });
        
    } catch (error) {
        console.error('❌ Error seeding demo data:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to seed demo data',
            error: error.message
        });
    }
});

module.exports = router;
