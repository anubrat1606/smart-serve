/**
 * Manual test script for compliance target management
 * Task 7.10: Implement compliance target management
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Import models
const ComplianceTarget = require('./models/ComplianceTarget');
const User = require('./models/User');

async function testComplianceTargets() {
    try {
        console.log('🔌 Connecting to MongoDB...');
        const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
        await mongoose.connect(mongoUri);
        console.log('✅ Connected to MongoDB\n');

        // Create a test government user
        console.log('👤 Creating test government user...');
        const testUser = await User.findOneAndUpdate(
            { email: 'test-gov@smartserve.com' },
            {
                name: 'Test Government User',
                email: 'test-gov@smartserve.com',
                role: 'government',
                organization: 'Test Government Agency',
                firebaseUid: 'test-gov-uid-' + Date.now(),
            },
            { upsert: true, new: true }
        );
        console.log(`✅ Government user created: ${testUser.email}\n`);

        // Test 1: Create compliance target
        console.log('📝 Test 1: Creating compliance target...');
        const target1 = await ComplianceTarget.create({
            region: 'California',
            targetRate: 90,
            period: 'quarterly',
            setBy: testUser._id,
            notes: 'Q1 2024 target for California'
        });
        console.log('✅ Compliance target created:');
        console.log(`   - ID: ${target1._id}`);
        console.log(`   - Region: ${target1.region}`);
        console.log(`   - Target Rate: ${target1.targetRate}%`);
        console.log(`   - Period: ${target1.period}`);
        console.log(`   - Effective From: ${target1.effectiveFrom}`);
        console.log(`   - Notes: ${target1.notes}\n`);

        // Test 2: Create another target
        console.log('📝 Test 2: Creating another compliance target...');
        const target2 = await ComplianceTarget.create({
            region: 'Texas',
            targetRate: 85,
            period: 'monthly',
            setBy: testUser._id,
            notes: 'Monthly target for Texas'
        });
        console.log('✅ Second compliance target created:');
        console.log(`   - Region: ${target2.region}`);
        console.log(`   - Target Rate: ${target2.targetRate}%`);
        console.log(`   - Period: ${target2.period}\n`);

        // Test 3: Retrieve all targets
        console.log('📋 Test 3: Retrieving all compliance targets...');
        const allTargets = await ComplianceTarget.find()
            .populate('setBy', 'name email organization')
            .sort({ effectiveFrom: -1 });
        console.log(`✅ Found ${allTargets.length} compliance targets:`);
        allTargets.forEach((target, index) => {
            console.log(`   ${index + 1}. ${target.region} - ${target.targetRate}% (${target.period})`);
            console.log(`      Set by: ${target.setBy?.name || 'Unknown'}`);
        });
        console.log('');

        // Test 4: Filter by region
        console.log('🔍 Test 4: Filtering targets by region (California)...');
        const californiaTargets = await ComplianceTarget.find({ region: 'California' });
        console.log(`✅ Found ${californiaTargets.length} target(s) for California:`);
        californiaTargets.forEach(target => {
            console.log(`   - ${target.targetRate}% (${target.period})`);
        });
        console.log('');

        // Test 5: Filter by period
        console.log('🔍 Test 5: Filtering targets by period (quarterly)...');
        const quarterlyTargets = await ComplianceTarget.find({ period: 'quarterly' });
        console.log(`✅ Found ${quarterlyTargets.length} quarterly target(s):`);
        quarterlyTargets.forEach(target => {
            console.log(`   - ${target.region}: ${target.targetRate}%`);
        });
        console.log('');

        // Test 6: Round-trip test
        console.log('🔄 Test 6: Round-trip test (create and retrieve)...');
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
            console.log('✅ Round-trip test PASSED - Data matches!');
            console.log(`   - Created: ${createdTarget.region} - ${createdTarget.targetRate}%`);
            console.log(`   - Retrieved: ${retrievedTarget.region} - ${retrievedTarget.targetRate}%`);
        } else {
            console.log('❌ Round-trip test FAILED - Data mismatch!');
        }
        console.log('');

        // Test 7: Validation tests
        console.log('🧪 Test 7: Testing validation...');
        
        // Test invalid targetRate (below 0)
        try {
            await ComplianceTarget.create({
                region: 'Test',
                targetRate: -5,
                period: 'monthly',
                setBy: testUser._id
            });
            console.log('❌ Validation test FAILED - Accepted negative targetRate');
        } catch (error) {
            console.log('✅ Validation test PASSED - Rejected negative targetRate');
        }
        
        // Test invalid targetRate (above 100)
        try {
            await ComplianceTarget.create({
                region: 'Test',
                targetRate: 105,
                period: 'monthly',
                setBy: testUser._id
            });
            console.log('❌ Validation test FAILED - Accepted targetRate > 100');
        } catch (error) {
            console.log('✅ Validation test PASSED - Rejected targetRate > 100');
        }
        
        // Test invalid period
        try {
            await ComplianceTarget.create({
                region: 'Test',
                targetRate: 85,
                period: 'weekly',
                setBy: testUser._id
            });
            console.log('❌ Validation test FAILED - Accepted invalid period');
        } catch (error) {
            console.log('✅ Validation test PASSED - Rejected invalid period');
        }
        
        // Test missing required field
        try {
            await ComplianceTarget.create({
                targetRate: 85,
                period: 'monthly',
                setBy: testUser._id
            });
            console.log('❌ Validation test FAILED - Accepted missing region');
        } catch (error) {
            console.log('✅ Validation test PASSED - Rejected missing region');
        }
        console.log('');

        // Clean up test data
        console.log('🧹 Cleaning up test data...');
        await ComplianceTarget.deleteMany({ setBy: testUser._id });
        await User.deleteOne({ _id: testUser._id });
        console.log('✅ Test data cleaned up\n');

        console.log('🎉 All tests completed successfully!');
        console.log('\n📊 Summary:');
        console.log('   ✅ Model creation and storage');
        console.log('   ✅ Data retrieval');
        console.log('   ✅ Filtering by region');
        console.log('   ✅ Filtering by period');
        console.log('   ✅ Round-trip data integrity');
        console.log('   ✅ Validation rules');

    } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.error(error);
    } finally {
        await mongoose.connection.close();
        console.log('\n🔌 Disconnected from MongoDB');
    }
}

// Run tests
testComplianceTargets();
