# Debug Steps for SmartServe Issues

## Issue 1: 198% Compliance Rate ✅ FIXED
- **Fix Applied**: Added `Math.min(rawComplianceRate, 100)` cap in `backend/routes/government.js`
- **Test**: Login as government user and check compliance percentage

## Issue 2: ESG Dashboard No Data
**Possible Causes**:
1. ESG demo data not seeded
2. Pickup model structure mismatch with ESG reporter expectations
3. Date filtering issues in ESG reporter

**Debug Commands**:
```bash
# Check if ESG data exists
cd backend
node -e "require('dotenv').config(); const mongoose = require('mongoose'); const FoodLog = require('./models/FoodLog'); mongoose.connect(process.env.MONGO_URI).then(async () => { const count = await FoodLog.countDocuments(); console.log('FoodLog count:', count); process.exit(); });"

# Run ESG seeder
node seed-esg-demo-data.js

# Check Pickup model
node -e "require('dotenv').config(); const mongoose = require('mongoose'); const Pickup = require('./models/Pickup'); mongoose.connect(process.env.MONGO_URI).then(async () => { const count = await Pickup.countDocuments(); console.log('Pickup count:', count); const sample = await Pickup.findOne().populate('surplusId'); console.log('Sample pickup:', JSON.stringify(sample, null, 2)); process.exit(); });"
```

## Issue 3: Kitchen Portal Not Opening
**Possible Causes**:
1. Backend API `/api/kitchen/analytics` endpoint error
2. Backend API `/api/kitchen/surplus` endpoint error
3. Authentication token issues
4. CORS issues

**Debug Steps**:
1. Check browser console for errors
2. Check network tab for failed API calls
3. Test API endpoints directly:
```bash
# Test kitchen analytics endpoint
curl -H "Authorization: Bearer YOUR_TOKEN" http://localhost:5000/api/kitchen/analytics?days=30

# Test kitchen surplus endpoint
curl -H "Authorization: Bearer YOUR_TOKEN" http://localhost:5000/api/kitchen/surplus
```

## Quick Fix Script
Create a test script to verify all endpoints:

```javascript
// test-endpoints.js
const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

async function testEndpoints() {
    // Test health
    const health = await axios.get(`${BASE_URL}/health`);
    console.log('Health:', health.data);
    
    // Add more tests...
}

testEndpoints().catch(console.error);
```
