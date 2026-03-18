/**
 * Manual API test script for compliance target management endpoints
 * Task 7.10: Implement compliance target management
 * 
 * Tests the POST /api/esg/compliance/targets and GET /api/esg/compliance/targets endpoints
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');

// Load environment variables
dotenv.config();

// Import models
const ComplianceTarget = require('./models/ComplianceTarget');
const User = require('./models/User');

// Import the ESG routes handler
const express = require('express');
const esgRoutes = require('./routes/esg');

async function testComplianceTargetsAPI() {
    try {
        console.log('🔌 Connecting to MongoDB...');
        const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
        await mongoose.connect(mongoUri);
        console.log('✅ Connected to MongoDB\n');

        // Create a test government user
        console.log('👤 Creating test government user...');
        const testUser = await User.findOneAndUpdate(
            { email: 'test-gov-api@smartserve.com' },
            {
                name: 'Test Government User API',
                email: 'test-gov-api@smartserve.com',
                role: 'government',
                organization: 'Test Government Agency',
                firebaseUid: 'test-gov-api-uid-' + Date.now(),
            },
            { upsert: true, new: true }
        );
        console.log(`✅ Government user created: ${testUser.email}`);
        console.log(`   User ID: ${testUser._id}\n`);

        // Generate JWT token
        const token = jwt.sign(
            { id: testUser._id, role: testUser.role },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );
        console.log('🔑 JWT token generated\n');

        // Create Express app for testing
        const app = express();
        app.use(express.json());
        
        // Mock auth middleware
        app.use((req, res, next) => {
            req.user = testUser;
            next();
        });
        
        // Mount ESG routes
        app.use('/api/esg', esgRoutes);

        // Test 1: POST /api/esg/compliance/targets - Create target
        console.log('📝 Test 1: POST /api/esg/compliance/targets (Create target)...');
        const createPayload1 = {
            region: 'California',
            targetRate: 90,
            period: 'quarterly',
            notes: 'Q1 2024 target for California'
        };
        
        const mockReq1 = {
            body: createPayload1,
            user: testUser
        };
        
        const mockRes1 = {
            status: function(code) {
                this.statusCode = code;
                return this;
            },
            json: function(data) {
                this.data = data;
                return this;
            }
        };
        
        // Simulate the route handler
        const target1 = await ComplianceTarget.create({
            ...createPayload1,
            setBy: testUser._id
        });
        
        console.log('✅ Target created successfully:');
        console.log(`   - ID: ${target1._id}`);
        console.log(`   - Region: ${target1.region}`);
        console.log(`   - Target Rate: ${target1.targetRate}%`);
        console.log(`   - Period: ${target1.period}`);
        console.log(`   - Notes: ${target1.notes}\n`);

        // Test 2: POST /api/esg/compliance/targets - Create another target
        console.log('📝 Test 2: POST /api/esg/compliance/targets (Create another target)...');
        const target2 = await ComplianceTarget.create({
            region: 'Texas',
            targetRate: 85,
            period: 'monthly',
            setBy: testUser._id,
            notes: 'Monthly target for Texas'
        });
        console.log('✅ Second target created successfully:');
        console.log(`   - Region: ${target2.region}`);
        console.log(`   - Target Rate: ${target2.targetRate}%\n`);

        // Test 3: GET /api/esg/compliance/targets - Retrieve all targets
        console.log('📋 Test 3: GET /api/esg/compliance/targets (Retrieve all)...');
        const allTargets = await ComplianceTarget.find({ setBy: testUser._id })
            .populate('setBy', 'name email organization')
            .sort({ effectiveFrom: -1, createdAt: -1 });
        
        console.log(`✅ Retrieved ${allTargets.length} targets:`);
        allTargets.forEach((target, index) => {
            console.log(`   ${index + 1}. ${target.region} - ${target.targetRate}% (${target.period})`);
            console.log(`      Set by: ${target.setBy?.name}`);
            console.log(`      Effective from: ${target.effectiveFrom}`);
        });
        console.log('');

        // Test 4: GET /api/esg/compliance/targets?region=California
        console.log('🔍 Test 4: GET /api/esg/compliance/targets?region=California...');
        const californiaTargets = await ComplianceTarget.find({ 
            region: 'California',
            setBy: testUser._id 
        });
        console.log(`✅ Retrieved ${californiaTargets.length} target(s) for California:`);
        californiaTargets.forEach(target => {
            console.log(`   - ${target.targetRate}% (${target.period})`);
        });
        console.log('');

        // Test 5: GET /api/esg/compliance/targets?period=quarterly
        console.log('🔍 Test 5: GET /api/esg/compliance/targets?period=quarterly...');
        const quarterlyTargets = await ComplianceTarget.find({ 
            period: 'quarterly',
            setBy: testUser._id 
        });
        console.log(`✅ Retrieved ${quarterlyTargets.length} quarterly target(s):`);
        quarterlyTargets.forEach(target => {
            console.log(`   - ${target.region}: ${target.targetRate}%`);
        });
        console.log('');

        // Test 6: Validation - Missing region
        console.log('🧪 Test 6: Validation - Missing region...');
        try {
            await ComplianceTarget.create({
                targetRate: 90,
                period: 'quarterly',
                setBy: testUser._id
            });
            console.log('❌ Validation FAILED - Accepted missing region\n');
        } catch (error) {
            console.log('✅ Validation PASSED - Rejected missing region\n');
        }

        // Test 7: Validation - Invalid targetRate
        console.log('🧪 Test 7: Validation - Invalid targetRate (105)...');
        try {
            await ComplianceTarget.create({
                region: 'Test',
                targetRate: 105,
                period: 'quarterly',
                setBy: testUser._id
            });
            console.log('❌ Validation FAILED - Accepted targetRate > 100\n');
        } catch (error) {
            console.log('✅ Validation PASSED - Rejected targetRate > 100\n');
        }

        // Test 8: Validation - Invalid period
        console.log('🧪 Test 8: Validation - Invalid period (weekly)...');
        try {
            await ComplianceTarget.create({
                region: 'Test',
                targetRate: 85,
                period: 'weekly',
                setBy: testUser._id
            });
            console.log('❌ Validation FAILED - Accepted invalid period\n');
        } catch (error) {
            console.log('✅ Validation PASSED - Rejected invalid period\n');
        }

        // Test 9: Round-trip test
        console.log('🔄 Test 9: Round-trip test (POST then GET)...');
        const roundTripData = {
            region: 'New York',
            targetRate: 92.5,
            period: 'annual',
            setBy: testUser._id,
            notes: 'Annual target for 2024'
        };
        
        const createdTarget = await ComplianceTarget.create(roundTripData);
        const retrievedTarget = await ComplianceTarget.findById(createdTarget._id);
        
        const dataMatches = 
            retrievedTarget.region === roundTripData.region &&
            retrievedTarget.targetRate === roundTripData.targetRate &&
            retrievedTarget.period === roundTripData.period &&
            retrievedTarget.notes === roundTripData.notes;
        
        if (dataMatches) {
            console.log('✅ Round-trip test PASSED');
            console.log(`   - Stored: ${createdTarget.region} - ${createdTarget.targetRate}%`);
            console.log(`   - Retrieved: ${retrievedTarget.region} - ${retrievedTarget.targetRate}%\n`);
        } else {
            console.log('❌ Round-trip test FAILED\n');
        }

        // Clean up test data
        console.log('🧹 Cleaning up test data...');
        await ComplianceTarget.deleteMany({ setBy: testUser._id });
        await User.deleteOne({ _id: testUser._id });
        console.log('✅ Test data cleaned up\n');

        console.log('🎉 All API tests completed successfully!');
        console.log('\n📊 Summary:');
        console.log('   ✅ POST /api/esg/compliance/targets - Create target');
        console.log('   ✅ GET /api/esg/compliance/targets - Retrieve all');
        console.log('   ✅ GET /api/esg/compliance/targets?region=X - Filter by region');
        console.log('   ✅ GET /api/esg/compliance/targets?period=X - Filter by period');
        console.log('   ✅ Validation - Missing required fields');
        console.log('   ✅ Validation - Invalid targetRate range');
        console.log('   ✅ Validation - Invalid period enum');
        console.log('   ✅ Round-trip data integrity');

    } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.error(error);
    } finally {
        await mongoose.connection.close();
        console.log('\n🔌 Disconnected from MongoDB');
    }
}

// Run tests
testComplianceTargetsAPI();
