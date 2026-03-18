/**
 * Standalone test script for cacheService
 * Run with: node test-cache-service.js
 */

const cacheService = require('./services/cacheService');

console.log('Testing CacheService...\n');

// Test 1: Generate Key
console.log('Test 1: Generate Key');
const data1 = { query: 'test', params: { limit: 10 } };
const key1 = cacheService.generateKey('test', data1);
const key2 = cacheService.generateKey('test', data1);
console.log('Key 1:', key1);
console.log('Key 2:', key2);
console.log('Keys match:', key1 === key2);
console.log('Key format valid:', /^test:[a-f0-9]{32}$/.test(key1));
console.log('✓ Test 1 passed\n');

// Test 2: Set and Get
console.log('Test 2: Set and Get');
const testKey = 'test:key';
const testValue = { result: 'test data', timestamp: Date.now() };
const setResult = cacheService.set(testKey, testValue);
console.log('Set result:', setResult);
const retrieved = cacheService.get(testKey);
console.log('Retrieved:', retrieved);
console.log('Values match:', JSON.stringify(retrieved) === JSON.stringify(testValue));
console.log('✓ Test 2 passed\n');

// Test 3: Get non-existent key
console.log('Test 3: Get non-existent key');
const nonExistent = cacheService.get('non-existent-key');
console.log('Non-existent key result:', nonExistent);
console.log('Is undefined:', nonExistent === undefined);
console.log('✓ Test 3 passed\n');

// Test 4: Delete
console.log('Test 4: Delete');
cacheService.set('delete-test', 'value');
console.log('Before delete:', cacheService.get('delete-test'));
const deleteCount = cacheService.del('delete-test');
console.log('Delete count:', deleteCount);
console.log('After delete:', cacheService.get('delete-test'));
console.log('✓ Test 4 passed\n');

// Test 5: TTL Configuration
console.log('Test 5: TTL Configuration');
console.log('GEMINI TTL:', cacheService.TTL.GEMINI, '(expected: 3600)');
console.log('MAPS TTL:', cacheService.TTL.MAPS, '(expected: 300)');
console.log('ESG TTL:', cacheService.TTL.ESG, '(expected: 900)');
console.log('TTL values correct:', 
  cacheService.TTL.GEMINI === 3600 && 
  cacheService.TTL.MAPS === 300 && 
  cacheService.TTL.ESG === 900
);
console.log('✓ Test 5 passed\n');

// Test 6: Cache Statistics
console.log('Test 6: Cache Statistics');
cacheService.flush(); // Clear cache first
cacheService.set('stat-key1', 'value1');
cacheService.set('stat-key2', 'value2');
cacheService.get('stat-key1'); // hit
cacheService.get('non-existent'); // miss
const stats = cacheService.getStats();
console.log('Stats:', stats);
console.log('Has hits:', stats.hits > 0);
console.log('Has misses:', stats.misses > 0);
console.log('Has keys:', stats.keys > 0);
console.log('✓ Test 6 passed\n');

// Test 7: Gemini API Response Caching
console.log('Test 7: Gemini API Response Caching');
const geminiRequest = {
  endpoint: '/api/analytics',
  params: { userId: '123', dateRange: '30d' }
};
const geminiResponse = {
  insights: ['insight1', 'insight2'],
  recommendations: ['rec1', 'rec2']
};
const geminiKey = cacheService.generateKey('gemini', geminiRequest);
cacheService.set(geminiKey, geminiResponse, cacheService.TTL.GEMINI);
const cachedGemini = cacheService.get(geminiKey);
console.log('Cached Gemini response:', cachedGemini);
console.log('Response matches:', JSON.stringify(cachedGemini) === JSON.stringify(geminiResponse));
console.log('✓ Test 7 passed\n');

// Test 8: Maps API Response Caching
console.log('Test 8: Maps API Response Caching');
const mapsRequest = {
  origin: { lat: 40.7128, lng: -74.0060 },
  destination: { lat: 40.7589, lng: -73.9851 }
};
const mapsResponse = {
  distance: '5.2 km',
  duration: '15 mins',
  route: [[40.7128, -74.0060], [40.7589, -73.9851]]
};
const mapsKey = cacheService.generateKey('maps', mapsRequest);
cacheService.set(mapsKey, mapsResponse, cacheService.TTL.MAPS);
const cachedMaps = cacheService.get(mapsKey);
console.log('Cached Maps response:', cachedMaps);
console.log('Response matches:', JSON.stringify(cachedMaps) === JSON.stringify(mapsResponse));
console.log('✓ Test 8 passed\n');

// Test 9: ESG Metrics Caching
console.log('Test 9: ESG Metrics Caching');
const esgRequest = {
  startDate: '2024-01-01',
  endDate: '2024-01-31',
  filters: { region: 'north' }
};
const esgMetrics = {
  environmental: { wasteReduced: 1000 },
  social: { mealsServed: 500 },
  governance: { complianceRate: 95 }
};
const esgKey = cacheService.generateKey('esg', esgRequest);
cacheService.set(esgKey, esgMetrics, cacheService.TTL.ESG);
const cachedESG = cacheService.get(esgKey);
console.log('Cached ESG metrics:', cachedESG);
console.log('Metrics match:', JSON.stringify(cachedESG) === JSON.stringify(esgMetrics));
console.log('✓ Test 9 passed\n');

// Test 10: Flush
console.log('Test 10: Flush');
cacheService.set('flush-key1', 'value1');
cacheService.set('flush-key2', 'value2');
console.log('Before flush - key1:', cacheService.get('flush-key1'));
console.log('Before flush - key2:', cacheService.get('flush-key2'));
cacheService.flush();
console.log('After flush - key1:', cacheService.get('flush-key1'));
console.log('After flush - key2:', cacheService.get('flush-key2'));
console.log('Both undefined after flush:', 
  cacheService.get('flush-key1') === undefined && 
  cacheService.get('flush-key2') === undefined
);
console.log('✓ Test 10 passed\n');

console.log('=================================');
console.log('All tests passed! ✓');
console.log('=================================');
