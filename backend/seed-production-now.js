/**
 * EMERGENCY: Seed Production Database Directly
 * Run this with: MONGO_URI=your_production_uri node seed-production-now.js
 */

require('dotenv').config();
const mongoose = require('mongoose');

// Use production MongoDB URI
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
    console.error('❌ MONGO_URI environment variable is required!');
    console.log('Usage: node seed-production-now.js');
    process.exit(1);
}

console.log('🔌 Connecting to production MongoDB...');
console.log('URI:', MONGO_URI.replace(/\/\/([^:]+):([^@]+)@/, '//$1:****@')); // Hide password

mongoose.connect(MONGO_URI)
    .then(async () => {
        console.log('✅ Connected to production MongoDB!');
        
        // Import the seeder
        const path = require('path');
        const seedScript = require('./seed-esg-demo-data.js');
        
        console.log('\n🌱 Running demo data seeder on PRODUCTION database...');
        console.log('⚠️  This will create demo users and data in your production database.\n');
        
        // The seeder will run automatically when required
        // Just wait for it to complete
        
    })
    .catch(err => {
        console.error('❌ MongoDB connection error:', err.message);
        process.exit(1);
    });
