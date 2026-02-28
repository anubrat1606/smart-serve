/**
 * ESG Demo Data Seeder
 * Creates realistic demo data for ESG Dashboard presentation
 * 
 * This script populates:
 * - Food logs with carbon impact calculations
 * - Pickups with redistribution data
 * - Users (kitchens, NGOs, government)
 * - Audit logs for governance metrics
 */

require('dotenv').config();
const mongoose = require('mongoose');
const FoodLog = require('./models/FoodLog');
const Pickup = require('./models/Pickup');
const User = require('./models/User');
const AuditLog = require('./models/AuditLog');
const EmissionFactor = require('./models/EmissionFactor');

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ MongoDB Connected'))
    .catch(err => {
        console.error('❌ MongoDB connection error:', err);
        process.exit(1);
    });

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

/**
 * Generate random date within last N days
 */
function randomDate(daysAgo) {
    const date = new Date();
    date.setDate(date.getDate() - Math.floor(Math.random() * daysAgo));
    return date;
}

/**
 * Generate random number between min and max
 */
function randomBetween(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Create demo kitchen users
 */
async function createDemoKitchens() {
    console.log('\n📍 Creating demo kitchen users...');
    
    const kitchens = [];
    
    for (let i = 0; i < 50; i++) {
        const region = REGIONS[i % REGIONS.length];
        const institutionType = INSTITUTION_TYPES[i % INSTITUTION_TYPES.length];
        
        const kitchen = {
            name: `${institutionType} Kitchen ${i + 1}`,
            email: `kitchen${i + 1}@demo.com`,
            password: 'demo123', // Will be hashed by pre-save hook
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
                coordinates: [
                    72.8777 + (Math.random() - 0.5) * 2, // Longitude around Mumbai
                    19.0760 + (Math.random() - 0.5) * 2  // Latitude around Mumbai
                ]
            }
        };
        
        kitchens.push(kitchen);
    }
    
    // Check if kitchens already exist
    const existingCount = await User.countDocuments({ role: 'kitchen', email: /kitchen.*@demo\.com/ });
    
    if (existingCount > 0) {
        console.log(`⚠️  Found ${existingCount} existing demo kitchens, deleting them first...`);
        await User.deleteMany({ role: 'kitchen', email: /kitchen.*@demo\.com/ });
    }
    
    const created = await User.insertMany(kitchens);
    console.log(`✅ Created ${created.length} demo kitchens`);
    
    return created;
}

/**
 * Create demo NGO users
 */
async function createDemoNGOs() {
    console.log('\n🤝 Creating demo NGO users...');
    
    const ngos = [];
    
    for (let i = 0; i < 25; i++) {
        const region = REGIONS[i % REGIONS.length];
        
        const ngo = {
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
                coordinates: [
                    72.8777 + (Math.random() - 0.5) * 2,
                    19.0760 + (Math.random() - 0.5) * 2
                ]
            }
        };
        
        ngos.push(ngo);
    }
    
    const existingCount = await User.countDocuments({ role: 'ngo', email: /ngo.*@demo\.com/ });
    
    if (existingCount > 0) {
        console.log(`⚠️  Found ${existingCount} existing demo NGOs, deleting them first...`);
        await User.deleteMany({ role: 'ngo', email: /ngo.*@demo\.com/ });
    }
    
    const created = await User.insertMany(ngos);
    console.log(`✅ Created ${created.length} demo NGOs`);
    
    return created;
}

/**
 * Create demo food logs with carbon calculations
 */
async function createDemoFoodLogs(kitchens) {
    console.log('\n🍽️  Creating demo food logs...');
    
    const foodLogs = [];
    const emissionFactors = await EmissionFactor.find().lean();
    
    // Create 500 food logs over the last 90 days for substantial data
    for (let i = 0; i < 500; i++) {
        const kitchen = kitchens[i % kitchens.length];
        const date = randomDate(90);
        
        // Generate random food items with realistic quantities
        const numItems = randomBetween(4, 8);
        const items = [];
        let totalPrepared = 0;
        let totalLeftover = 0;
        let carbonImpact = 0;
        
        for (let j = 0; j < numItems; j++) {
            const food = FOOD_CATEGORIES[j % FOOD_CATEGORIES.length];
            // Larger, more realistic quantities (20-100 kg per item)
            const prepared = randomBetween(20, 100);
            // Leftover between 5-25% of prepared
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
        
        const foodLog = {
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
        };
        
        foodLogs.push(foodLog);
    }
    
    // Clear existing demo food logs
    await FoodLog.deleteMany({ kitchenId: { $in: kitchens.map(k => k._id) } });
    
    const created = await FoodLog.insertMany(foodLogs);
    console.log(`✅ Created ${created.length} demo food logs`);
    
    return created;
}

/**
 * Create demo pickups (redistribution data)
 */
async function createDemoPickups(kitchens, ngos, foodLogs) {
    console.log('\n🚚 Creating demo surplus listings and pickups...');
    
    const SurplusListing = require('./models/SurplusListing');
    const surplusListings = [];
    const pickups = [];
    
    // Create surplus listings for 60% of food logs
    const logsWithSurplus = foodLogs.slice(0, Math.floor(foodLogs.length * 0.6));
    
    for (const log of logsWithSurplus) {
        const kitchen = kitchens.find(k => k._id.toString() === log.kitchenId.toString());
        
        // Convert food log items to surplus food items
        const foodItems = log.items.map(item => ({
            name: item.name,
            quantity: item.quantityLeftover,
            unit: item.unit,
            foodType: item.name.toLowerCase().includes('chicken') || item.name.toLowerCase().includes('fish') ? 'cooked_nonveg' : 'cooked_veg',
            timePrepared: log.date,
            storageCondition: 'refrigerated'
        }));
        
        const surplus = {
            kitchenId: log.kitchenId,
            foodItems: foodItems,
            safetyStatus: 'safe',
            status: 'listed',
            expiresAt: new Date(log.date.getTime() + 6 * 60 * 60 * 1000), // 6 hours after meal
            location: kitchen.location,
            createdAt: log.date,
            updatedAt: log.date
        };
        
        surplusListings.push(surplus);
    }
    
    // Clear existing demo surplus listings
    await SurplusListing.deleteMany({ kitchenId: { $in: kitchens.map(k => k._id) } });
    
    const createdSurplus = await SurplusListing.insertMany(surplusListings);
    console.log(`✅ Created ${createdSurplus.length} demo surplus listings`);
    
    // Create pickups for 80% of surplus listings
    const surplusWithPickups = createdSurplus.slice(0, Math.floor(createdSurplus.length * 0.8));
    
    for (const surplus of surplusWithPickups) {
        const ngo = ngos[Math.floor(Math.random() * ngos.length)];
        
        const pickup = {
            surplusId: surplus._id,
            kitchenId: surplus.kitchenId,
            ngoId: ngo._id,
            volunteerName: `Volunteer ${Math.floor(Math.random() * 100)}`,
            volunteerPhone: `+91${randomBetween(7000000000, 9999999999)}`,
            status: ['accepted', 'on_the_way', 'collected', 'delivered'][Math.floor(Math.random() * 4)],
            deliveredAt: new Date(surplus.createdAt.getTime() + 4 * 60 * 60 * 1000),
            createdAt: surplus.createdAt,
            updatedAt: surplus.createdAt
        };
        
        pickups.push(pickup);
    }
    
    // Clear existing demo pickups
    await Pickup.deleteMany({ kitchenId: { $in: kitchens.map(k => k._id) } });
    
    const createdPickups = await Pickup.insertMany(pickups);
    console.log(`✅ Created ${createdPickups.length} demo pickups`);
    
    return { surplusListings: createdSurplus, pickups: createdPickups };
}

/**
 * Create demo audit logs (governance data)
 */
async function createDemoAuditLogs(kitchens) {
    console.log('\n📋 Creating demo audit logs...');
    
    const auditLogs = [];
    const actions = ['create', 'update', 'delete', 'export'];
    const entityTypes = ['FoodLog', 'Pickup', 'User', 'ESGReport', 'SurplusListing'];
    
    // Create 250 audit logs for better governance metrics
    for (let i = 0; i < 250; i++) {
        const kitchen = kitchens[i % kitchens.length];
        const date = randomDate(90);
        
        const auditLog = {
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
        };
        
        auditLogs.push(auditLog);
    }
    
    // Clear existing demo audit logs
    await AuditLog.deleteMany({ userId: { $in: kitchens.map(k => k._id) } });
    
    const created = await AuditLog.insertMany(auditLogs);
    console.log(`✅ Created ${created.length} demo audit logs`);
    
    return created;
}

/**
 * Main seeding function
 */
async function seedDemoData() {
    try {
        console.log('🌱 Starting ESG demo data seeding...\n');
        
        // Create users
        const kitchens = await createDemoKitchens();
        const ngos = await createDemoNGOs();
        
        // Create food logs with carbon calculations
        const foodLogs = await createDemoFoodLogs(kitchens);
        
        // Create surplus listings and pickups (redistribution)
        const { surplusListings, pickups } = await createDemoPickups(kitchens, ngos, foodLogs);
        
        // Create audit logs (governance)
        const auditLogs = await createDemoAuditLogs(kitchens);
        
        console.log('\n✅ Demo data seeding completed successfully!');
        console.log('\n📊 Summary:');
        console.log(`   - Kitchens: ${kitchens.length}`);
        console.log(`   - NGOs: ${ngos.length}`);
        console.log(`   - Food Logs: ${foodLogs.length}`);
        console.log(`   - Surplus Listings: ${surplusListings.length}`);
        console.log(`   - Pickups: ${pickups.length}`);
        console.log(`   - Audit Logs: ${auditLogs.length}`);
        console.log('\n🎯 You can now view the ESG Dashboard with realistic demo data!');
        console.log('\n📍 Next steps:');
        console.log('   1. Login as government user');
        console.log('   2. Navigate to ESG Dashboard');
        console.log('   3. View environmental, social, and governance metrics');
        console.log('   4. Generate ESG reports for your presentation');
        
        process.exit(0);
    } catch (error) {
        console.error('❌ Error seeding demo data:', error);
        process.exit(1);
    }
}

// Run the seeder
seedDemoData();
