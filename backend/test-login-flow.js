/**
 * Test Kitchen and NGO login flow
 * Run with: node test-login-flow.js
 */

require('dotenv').config({ path: './.env' });
const axios = require('axios');

const API_BASE = 'http://localhost:5001/api';

async function testLogin(email, password, role) {
    try {
        console.log(`\n--- Testing ${role.toUpperCase()} Login ---`);
        console.log(`Email: ${email}`);
        
        const response = await axios.post(`${API_BASE}/auth/login`, {
            email,
            password
        });
        
        if (response.data.success) {
            console.log('✅ Login successful');
            console.log(`   User: ${response.data.user.name}`);
            console.log(`   Role: ${response.data.user.role}`);
            console.log(`   Token: ${response.data.token.substring(0, 20)}...`);
            
            // Test accessing dashboard endpoint
            const token = response.data.token;
            
            if (role === 'kitchen') {
                console.log('\n   Testing /api/kitchen/analytics...');
                const analyticsRes = await axios.get(`${API_BASE}/kitchen/analytics?days=30`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                console.log(`   ✅ Analytics endpoint works (${analyticsRes.data.data.overview.totalLogs} logs)`);
            } else if (role === 'ngo') {
                console.log('\n   Testing /api/ngo/dashboard...');
                const dashboardRes = await axios.get(`${API_BASE}/ngo/dashboard`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                console.log(`   ✅ Dashboard endpoint works (${dashboardRes.data.data.impact.totalDelivered} deliveries)`);
            }
            
            return true;
        } else {
            console.log('❌ Login failed:', response.data.message);
            return false;
        }
    } catch (error) {
        console.log('❌ Error:', error.response?.data?.message || error.message);
        if (error.response?.status === 401) {
            console.log('   → Authentication failed');
        } else if (error.response?.status === 403) {
            console.log('   → Authorization failed (wrong role)');
        } else if (error.code === 'ECONNREFUSED') {
            console.log('   → Server is not running! Start it with: npm start');
        }
        return false;
    }
}

async function runTests() {
    console.log('=== SmartServe Login Flow Test ===');
    console.log('Testing Kitchen and NGO authentication...\n');
    
    // Test Kitchen login
    await testLogin('kitchen1@demo.com', 'password123', 'kitchen');
    
    // Test NGO login
    await testLogin('ngo1@demo.com', 'password123', 'ngo');
    
    // Test Government login (for comparison)
    await testLogin('gov@demo.com', 'password123', 'government');
    
    console.log('\n=== Test Complete ===');
}

runTests();
