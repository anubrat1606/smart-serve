# ESG Demo Data Setup Instructions

## Overview
This guide explains how to populate your production database with realistic demo data for the ESG Dashboard presentation.

## What Gets Created
The demo data seeder creates:
- **200 Food Logs** with carbon impact calculations (last 90 days)
- **120 Surplus Listings** with food redistribution data
- **96 Pickups** showing NGO collection activities
- **100 Audit Logs** for governance tracking
- **20 Kitchen Users** across 5 regions (Maharashtra, Delhi, Karnataka, Tamil Nadu, Gujarat)
- **10 NGO Users** for food redistribution

## Running on Production (Render)

### Step 1: Access Render Shell
1. Go to https://dashboard.render.com
2. Find your `smartserve-backend` service
3. Click on the "Shell" tab

### Step 2: Run the Seeder
In the Render shell, execute:

```bash
node seed-esg-demo-data.js
```

This will take about 30-60 seconds to complete.

### Step 3: Verify Success
You should see output like:

```
✅ Demo data seeding completed successfully!

📊 Summary:
   - Kitchens: 20
   - NGOs: 10
   - Food Logs: 200
   - Surplus Listings: 120
   - Pickups: 96
   - Audit Logs: 100
```

## Running Locally

If you want to test locally first:

```bash
cd backend
node seed-esg-demo-data.js
```

## What to Show Judges

After seeding the data, you can demonstrate:

### 1. ESG Dashboard (Government View)
- Login as government user
- Navigate to "ESG Dashboard" from navbar
- Show:
  - **Environmental Metrics**: Waste reduced, CO₂e avoided, biogas energy, water saved
  - **Social Impact**: Meals redistributed, beneficiaries served, NGO partnerships
  - **Governance**: Audit trail, compliance tracking, data quality
  - **Interactive Charts**: Bar charts, line charts, pie charts with real data
  - **Filtering**: By region, institution type, date range

### 2. ESG Report Generator
- Navigate to "ESG Reports"
- Generate a report:
  - Select period (Monthly/Quarterly/Annual)
  - Choose language (English/Spanish/French)
  - Download in JSON or CSV format
  - Show SHA-256 checksum for audit verification

### 3. Kitchen Analytics
- Login as kitchen manager
- View carbon impact cards on food logs
- Show waste percentage and emission factors

## Data Characteristics

The demo data includes:
- **Realistic Carbon Calculations**: Based on FAO/UNEP emission factors
- **Regional Distribution**: Data across 5 major Indian regions
- **Time Series**: 90 days of historical data for trend analysis
- **Varied Institution Types**: Universities, Hospitals, Corporate, Hotels, Schools
- **Food Categories**: Rice, Wheat, Vegetables, Chicken, Dal, Paneer, Fish, Fruits
- **Redistribution Metrics**: 60% of food logs have surplus listings, 80% have pickups

## Resetting Demo Data

If you need to reset and regenerate the demo data:

```bash
# The seeder automatically clears existing demo data before creating new data
node seed-esg-demo-data.js
```

## Important Notes

1. **Demo Users**: The seeder creates users with email pattern `kitchen*@demo.com` and `ngo*@demo.com`
2. **Password**: All demo users have password `demo123`
3. **Production Safety**: The seeder only deletes data for demo users (identified by email pattern)
4. **Idempotent**: Safe to run multiple times - it will skip existing users and recreate logs

## Troubleshooting

### Error: MongoDB connection failed
- Check that `MONGO_URI` environment variable is set correctly in Render
- Verify MongoDB Atlas allows connections from Render's IP addresses

### Error: Validation failed
- Ensure you've run the database migration first:
  ```bash
  node migrations/migrate.js up
  node seed-emission-factors.js
  ```

### Dashboard shows "No data available"
- Wait 30-60 seconds for Render free tier to wake up
- Check browser console for API errors
- Verify backend is running at https://smartserve-backend-dosp.onrender.com

## Support

If you encounter issues:
1. Check Render logs for backend errors
2. Check browser console for frontend errors
3. Verify all environment variables are set correctly
4. Ensure database migration was run successfully
