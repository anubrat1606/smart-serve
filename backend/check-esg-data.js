/**
 * Quick diagnostic: checks if ESG seed data exists in Atlas
 * Usage: node check-esg-data.js
 */
const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const MONGO_URI = process.env.MONGO_URL || process.env.MONGO_URI || 'mongodb://localhost:27017/smartserve';

async function check() {
    console.log('Connecting to:', MONGO_URI.replace(/:([^@]+)@/, ':****@'));
    await mongoose.connect(MONGO_URI);

    const FoodLog  = require('./models/FoodLog');
    const Pickup   = require('./models/Pickup');
    const User     = require('./models/User');

    const kitchenCount  = await User.countDocuments({ role: 'kitchen' });
    const ngoCount      = await User.countDocuments({ role: 'ngo' });
    const foodLogCount  = await FoodLog.countDocuments();
    const pickupCount   = await Pickup.countDocuments({ status: 'delivered' });

    // Sample a food log to check field values
    const sampleLog = await FoodLog.findOne().lean();

    console.log('\n=== ESG Data Check ===');
    console.log(`Kitchens:          ${kitchenCount}`);
    console.log(`NGOs:              ${ngoCount}`);
    console.log(`Food logs:         ${foodLogCount}`);
    console.log(`Delivered pickups: ${pickupCount}`);

    if (sampleLog) {
        console.log('\nSample food log fields:');
        console.log(`  kitchenId:     ${sampleLog.kitchenId}`);
        console.log(`  totalLeftover: ${sampleLog.totalLeftover}`);
        console.log(`  carbonImpact:  ${sampleLog.carbonImpact}`);
        console.log(`  createdAt:     ${sampleLog.createdAt}`);
        console.log(`  date:          ${sampleLog.date}`);
    } else {
        console.log('\n⚠️  No food logs found — run: node seed-esg-demo.js');
    }

    if (pickupCount === 0) {
        console.log('⚠️  No delivered pickups — social metrics will be 0');
    }

    await mongoose.disconnect();
}

check().catch(err => { console.error(err); process.exit(1); });
