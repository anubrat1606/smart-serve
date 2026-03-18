/**
 * Test script to diagnose Kitchen and NGO dashboard authentication issues
 * Run with: node backend/test-dashboard-auth.js
 */

require('dotenv').config({ path: './.env' });
const mongoose = require('mongoose');
const User = require('./models/User');

async function testDashboardAuth() {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGO_URL);
        console.log('✅ Connected to MongoDB\n');

        // Find all users
        const allUsers = await User.find({}).select('name email role isApproved');
        
        console.log('=== ALL USERS ===');
        console.log(`Total users: ${allUsers.length}\n`);
        
        // Group by role
        const byRole = {
            kitchen: [],
            ngo: [],
            government: [],
            admin: []
        };
        
        allUsers.forEach(user => {
            if (byRole[user.role]) {
                byRole[user.role].push(user);
            }
        });
        
        // Display Kitchen users
        console.log('--- KITCHEN USERS ---');
        if (byRole.kitchen.length === 0) {
            console.log('❌ No kitchen users found!');
        } else {
            byRole.kitchen.forEach(user => {
                const status = user.isApproved ? '✅ Approved' : '❌ NOT APPROVED';
                console.log(`${status} | ${user.email} | ${user.name}`);
            });
        }
        console.log('');
        
        // Display NGO users
        console.log('--- NGO USERS ---');
        if (byRole.ngo.length === 0) {
            console.log('❌ No NGO users found!');
        } else {
            byRole.ngo.forEach(user => {
                const status = user.isApproved ? '✅ Approved' : '❌ NOT APPROVED';
                console.log(`${status} | ${user.email} | ${user.name}`);
            });
        }
        console.log('');
        
        // Display Government users
        console.log('--- GOVERNMENT USERS ---');
        if (byRole.government.length === 0) {
            console.log('❌ No government users found!');
        } else {
            byRole.government.forEach(user => {
                const status = user.isApproved ? '✅ Approved' : '❌ NOT APPROVED';
                console.log(`${status} | ${user.email} | ${user.name}`);
            });
        }
        console.log('');
        
        // Check for unapproved users
        const unapproved = allUsers.filter(u => !u.isApproved);
        if (unapproved.length > 0) {
            console.log('⚠️  WARNING: Found unapproved users:');
            unapproved.forEach(user => {
                console.log(`   - ${user.role}: ${user.email}`);
            });
            console.log('\n💡 TIP: Unapproved users cannot log in. Approve them using:');
            console.log('   db.users.updateMany({ isApproved: false }, { $set: { isApproved: true } })');
        } else {
            console.log('✅ All users are approved');
        }
        
        await mongoose.connection.close();
        console.log('\n✅ Test complete');
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

testDashboardAuth();
