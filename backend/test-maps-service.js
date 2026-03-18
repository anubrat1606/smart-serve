/**
 * Manual Test Script for Google Maps Service
 * 
 * This script tests the Maps Service functionality with sample data.
 * Run with: node test-maps-service.js
 */

require('dotenv').config();
const mapsService = require('./services/mapsService');

// Test data
const testLocations = {
  newDelhi: { lat: 28.6139, lng: 77.2090 },
  mumbai: { lat: 19.0760, lng: 72.8777 },
  bangalore: { lat: 12.9716, lng: 77.5946 },
  chennai: { lat: 13.0827, lng: 80.2707 }
};

async function runTests() {
  console.log('='.repeat(60));
  console.log('Google Maps Service - Manual Test');
  console.log('='.repeat(60));
  console.log();
  
  // Check if service is available
  console.log('1. Checking service availability...');
  const available = mapsService.isAvailable();
  console.log(`   Service available: ${available}`);
  
  if (!available) {
    console.log('   ⚠️  Google Maps API key not configured');
    console.log('   Tests will run in fallback mode');
  }
  console.log();
  
  // Test 1: Calculate Route
  console.log('2. Testing calculateRoute()...');
  try {
    const routeResult = await mapsService.calculateRoute(
      testLocations.newDelhi,
      testLocations.mumbai
    );
    
    if (routeResult.success) {
      console.log('   ✓ Route calculated successfully');
      console.log(`   Distance: ${routeResult.data.distanceText || (routeResult.data.distance / 1000).toFixed(2) + ' km'}`);
      console.log(`   Duration: ${routeResult.data.durationText || (routeResult.data.duration / 3600).toFixed(2) + ' hours'}`);
      console.log(`   Path points: ${routeResult.data.path.length}`);
    } else if (routeResult.fallback) {
      console.log('   ⚠️  Using fallback route (straight line)');
      console.log(`   Distance: ${(routeResult.route.distance / 1000).toFixed(2)} km`);
    } else {
      console.log('   ✗ Route calculation failed');
      console.log(`   Error: ${routeResult.message}`);
    }
  } catch (error) {
    console.log('   ✗ Error:', error.message);
  }
  console.log();
  
  // Test 2: Get ETA
  console.log('3. Testing getETA()...');
  try {
    const etaResult = await mapsService.getETA(
      testLocations.newDelhi,
      testLocations.bangalore
    );
    
    if (etaResult.success) {
      console.log('   ✓ ETA calculated successfully');
      console.log(`   Estimated arrival: ${new Date(etaResult.data.estimatedArrival).toLocaleString()}`);
      console.log(`   Duration: ${etaResult.data.durationText || (etaResult.data.duration / 3600).toFixed(2) + ' hours'}`);
      console.log(`   Distance: ${etaResult.data.distanceText || (etaResult.data.distance / 1000).toFixed(2) + ' km'}`);
    } else if (etaResult.fallback) {
      console.log('   ⚠️  Using fallback ETA estimation');
      console.log(`   Estimated arrival: ${new Date(etaResult.eta.estimatedArrival).toLocaleString()}`);
      console.log(`   Duration: ${(etaResult.eta.duration / 3600).toFixed(2)} hours`);
    } else {
      console.log('   ✗ ETA calculation failed');
      console.log(`   Error: ${etaResult.message}`);
    }
  } catch (error) {
    console.log('   ✗ Error:', error.message);
  }
  console.log();
  
  // Test 3: Geocode Address
  console.log('4. Testing geocodeAddress()...');
  try {
    const geocodeResult = await mapsService.geocodeAddress('India Gate, New Delhi');
    
    if (geocodeResult.success) {
      console.log('   ✓ Address geocoded successfully');
      console.log(`   Coordinates: ${geocodeResult.data.lat}, ${geocodeResult.data.lng}`);
      console.log(`   Formatted: ${geocodeResult.data.formattedAddress}`);
    } else if (geocodeResult.fallback) {
      console.log('   ⚠️  Geocoding unavailable (fallback mode)');
    } else {
      console.log('   ✗ Geocoding failed');
      console.log(`   Error: ${geocodeResult.message}`);
    }
  } catch (error) {
    console.log('   ✗ Error:', error.message);
  }
  console.log();
  
  // Test 4: Reverse Geocode
  console.log('5. Testing reverseGeocode()...');
  try {
    const reverseResult = await mapsService.reverseGeocode(
      testLocations.mumbai.lat,
      testLocations.mumbai.lng
    );
    
    if (reverseResult.success) {
      console.log('   ✓ Coordinates reverse geocoded successfully');
      console.log(`   Address: ${reverseResult.data.formattedAddress}`);
    } else if (reverseResult.fallback) {
      console.log('   ⚠️  Reverse geocoding unavailable (fallback mode)');
    } else {
      console.log('   ✗ Reverse geocoding failed');
      console.log(`   Error: ${reverseResult.message}`);
    }
  } catch (error) {
    console.log('   ✗ Error:', error.message);
  }
  console.log();
  
  // Test 5: Distance Matrix
  console.log('6. Testing getDistanceMatrix()...');
  try {
    const matrixResult = await mapsService.getDistanceMatrix(
      [testLocations.newDelhi, testLocations.mumbai],
      [testLocations.bangalore, testLocations.chennai]
    );
    
    if (matrixResult.success) {
      console.log('   ✓ Distance matrix calculated successfully');
      console.log(`   Origins: ${matrixResult.data.originAddresses.length}`);
      console.log(`   Destinations: ${matrixResult.data.destinationAddresses.length}`);
      console.log(`   Matrix rows: ${matrixResult.data.rows.length}`);
      
      // Display first result
      if (matrixResult.data.rows[0] && matrixResult.data.rows[0].elements[0]) {
        const element = matrixResult.data.rows[0].elements[0];
        console.log(`   Sample: ${element.distance.text}, ${element.duration.text}`);
      }
    } else if (matrixResult.fallback) {
      console.log('   ⚠️  Distance matrix unavailable (fallback mode)');
    } else {
      console.log('   ✗ Distance matrix calculation failed');
      console.log(`   Error: ${matrixResult.message}`);
    }
  } catch (error) {
    console.log('   ✗ Error:', error.message);
  }
  console.log();
  
  // Test 6: Straight-line distance calculation
  console.log('7. Testing calculateStraightLineDistance()...');
  try {
    const distance = mapsService.calculateStraightLineDistance(
      testLocations.newDelhi,
      testLocations.mumbai
    );
    console.log('   ✓ Straight-line distance calculated');
    console.log(`   Distance: ${(distance / 1000).toFixed(2)} km`);
  } catch (error) {
    console.log('   ✗ Error:', error.message);
  }
  console.log();
  
  console.log('='.repeat(60));
  console.log('Test Summary');
  console.log('='.repeat(60));
  console.log();
  
  if (available) {
    console.log('✓ Google Maps API is configured and working');
    console.log('  All features are available');
  } else {
    console.log('⚠️  Google Maps API is not configured');
    console.log('  Service is running in fallback mode');
    console.log('  To enable full functionality:');
    console.log('  1. Get a Google Maps API key from Google Cloud Console');
    console.log('  2. Add GOOGLE_MAPS_API_KEY to your .env file');
    console.log('  3. Restart the server');
  }
  console.log();
  console.log('Configuration:');
  console.log(`  Units: ${mapsService.CONFIG.units}`);
  console.log(`  Mode: ${mapsService.CONFIG.mode}`);
  console.log(`  Cache timeout: ${mapsService.CONFIG.cacheTimeout / 1000}s`);
  console.log();
}

// Run tests
runTests()
  .then(() => {
    console.log('Tests completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Test execution failed:', error);
    process.exit(1);
  });
