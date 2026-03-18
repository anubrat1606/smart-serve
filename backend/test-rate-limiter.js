/**
 * Manual Test Script for Rate Limiter
 * 
 * This script tests the rate limiter middleware functionality
 * Run with: node test-rate-limiter.js
 */

const { createRateLimiter, rateLimiters, getRateLimitStatus, clearRateLimit, getStats } = require('./middleware/rateLimiter');

console.log('🧪 Testing Rate Limiter Middleware\n');

// Mock request and response objects
function createMockReq(userId = 'test-user-123') {
  return {
    user: {
      id: userId,
      email: `${userId}@example.com`
    },
    path: '/api/test',
    method: 'GET'
  };
}

function createMockRes() {
  const res = {
    statusCode: 200,
    headers: {},
    status: function(code) {
      this.statusCode = code;
      return this;
    },
    json: function(data) {
      this.body = data;
      return this;
    },
    set: function(headers) {
      if (typeof headers === 'object') {
        Object.assign(this.headers, headers);
      } else if (arguments.length === 2) {
        this.headers[arguments[0]] = arguments[1];
      }
      return this;
    }
  };
  return res;
}

// Test 1: Basic rate limiting
console.log('Test 1: Basic rate limiting (max 3 requests)');
const limiter1 = createRateLimiter({
  max: 3,
  windowMs: 60000,
  endpoint: 'test1',
  message: 'Test rate limit exceeded'
});

let passCount = 0;
let blockCount = 0;

for (let i = 0; i < 5; i++) {
  const req = createMockReq('user1');
  const res = createMockRes();
  let nextCalled = false;
  
  limiter1(req, res, () => { nextCalled = true; });
  
  if (nextCalled) {
    passCount++;
    console.log(`  Request ${i + 1}: ✅ PASSED`);
  } else {
    blockCount++;
    console.log(`  Request ${i + 1}: ❌ BLOCKED (${res.statusCode})`);
    console.log(`    Retry-After: ${res.headers['Retry-After']}s`);
  }
}

console.log(`  Result: ${passCount} passed, ${blockCount} blocked`);
console.log(`  Expected: 3 passed, 2 blocked`);
console.log(`  Status: ${passCount === 3 && blockCount === 2 ? '✅ PASS' : '❌ FAIL'}\n`);

// Clear for next test
clearRateLimit('user1', 'test1');

// Test 2: Per-user rate limiting
console.log('Test 2: Per-user rate limiting');
const limiter2 = createRateLimiter({
  max: 2,
  windowMs: 60000,
  endpoint: 'test2'
});

let user1Pass = 0;
let user2Pass = 0;

// User 1 makes 2 requests
for (let i = 0; i < 2; i++) {
  const req = createMockReq('user1');
  const res = createMockRes();
  limiter2(req, res, () => { user1Pass++; });
}

// User 2 makes 2 requests
for (let i = 0; i < 2; i++) {
  const req = createMockReq('user2');
  const res = createMockRes();
  limiter2(req, res, () => { user2Pass++; });
}

console.log(`  User 1: ${user1Pass} requests passed`);
console.log(`  User 2: ${user2Pass} requests passed`);
console.log(`  Expected: Both users should have 2 requests passed`);
console.log(`  Status: ${user1Pass === 2 && user2Pass === 2 ? '✅ PASS' : '❌ FAIL'}\n`);

// Clear for next test
clearRateLimit('user1', 'test2');
clearRateLimit('user2', 'test2');

// Test 3: Rate limit headers
console.log('Test 3: Rate limit headers');
const limiter3 = createRateLimiter({
  max: 10,
  windowMs: 60000,
  endpoint: 'test3'
});

const req3 = createMockReq('user3');
const res3 = createMockRes();
limiter3(req3, res3, () => {});

console.log(`  X-RateLimit-Limit: ${res3.headers['X-RateLimit-Limit']}`);
console.log(`  X-RateLimit-Remaining: ${res3.headers['X-RateLimit-Remaining']}`);
console.log(`  X-RateLimit-Reset: ${res3.headers['X-RateLimit-Reset']}`);
console.log(`  Expected: Limit=10, Remaining=9, Reset=ISO date`);
console.log(`  Status: ${res3.headers['X-RateLimit-Limit'] === 10 && res3.headers['X-RateLimit-Remaining'] === 9 ? '✅ PASS' : '❌ FAIL'}\n`);

clearRateLimit('user3', 'test3');

// Test 4: Rate limit status
console.log('Test 4: Rate limit status');
const limiter4 = createRateLimiter({
  max: 5,
  windowMs: 60000,
  endpoint: 'test4'
});

// Make 3 requests
for (let i = 0; i < 3; i++) {
  const req = createMockReq('user4');
  const res = createMockRes();
  limiter4(req, res, () => {});
}

const status = getRateLimitStatus('user4', 'test4', 60000);
console.log(`  Request count: ${status.requestCount}`);
console.log(`  Oldest request: ${status.oldestRequest}`);
console.log(`  Newest request: ${status.newestRequest}`);
console.log(`  Expected: Count=3, timestamps defined`);
console.log(`  Status: ${status.requestCount === 3 && status.oldestRequest && status.newestRequest ? '✅ PASS' : '❌ FAIL'}\n`);

clearRateLimit('user4', 'test4');

// Test 5: Pre-configured rate limiters
console.log('Test 5: Pre-configured rate limiters');
console.log(`  Gemini limiter: ${typeof rateLimiters.gemini === 'function' ? '✅ Defined' : '❌ Missing'}`);
console.log(`  Google Maps limiter: ${typeof rateLimiters.googleMaps === 'function' ? '✅ Defined' : '❌ Missing'}`);
console.log(`  General limiter: ${typeof rateLimiters.general === 'function' ? '✅ Defined' : '❌ Missing'}`);

const allDefined = typeof rateLimiters.gemini === 'function' && 
                   typeof rateLimiters.googleMaps === 'function' && 
                   typeof rateLimiters.general === 'function';
console.log(`  Status: ${allDefined ? '✅ PASS' : '❌ FAIL'}\n`);

// Test 6: Statistics
console.log('Test 6: Statistics');
const stats = getStats();
console.log(`  Total keys: ${stats.totalKeys}`);
console.log(`  Gemini config: max=${stats.configs.gemini.max}, window=${stats.configs.gemini.windowMs / 1000}s`);
console.log(`  Maps config: max=${stats.configs.googleMaps.max}, window=${stats.configs.googleMaps.windowMs / 1000}s`);
console.log(`  General config: max=${stats.configs.general.max}, window=${stats.configs.general.windowMs / 1000}s`);

const configsCorrect = stats.configs.gemini.max === 100 &&
                       stats.configs.googleMaps.max === 500 &&
                       stats.configs.general.max === 1000;
console.log(`  Status: ${configsCorrect ? '✅ PASS' : '❌ FAIL'}\n`);

// Test 7: Unauthenticated requests
console.log('Test 7: Unauthenticated requests (should skip rate limiting)');
const limiter7 = createRateLimiter({
  max: 1,
  windowMs: 60000,
  endpoint: 'test7'
});

let unauthPass = 0;
for (let i = 0; i < 3; i++) {
  const req = { user: null, path: '/api/test', method: 'GET' };
  const res = createMockRes();
  limiter7(req, res, () => { unauthPass++; });
}

console.log(`  Unauthenticated requests passed: ${unauthPass}`);
console.log(`  Expected: All 3 requests should pass`);
console.log(`  Status: ${unauthPass === 3 ? '✅ PASS' : '❌ FAIL'}\n`);

console.log('✅ All tests completed!');
