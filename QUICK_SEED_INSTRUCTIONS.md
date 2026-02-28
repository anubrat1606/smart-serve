# 🚀 Quick Seed Instructions - Get ESG Data in 2 Minutes!

## Option 1: Use the Seed Page (EASIEST - Recommended!)

1. **Open the seed page**: Open `SEED_DATA_PAGE.html` in your browser (just double-click the file)

2. **Enter your credentials**:
   - Email: Your government/admin user email
   - Password: Your password

3. **Click "Seed Demo Data"**:
   - Wait 60-90 seconds (Render cold start + data creation)
   - You'll see a success message with the data counts

4. **View the ESG Dashboard**:
   - Go to https://smartserve-nmims.web.app/government/esg
   - Refresh the page
   - You should see all the metrics and charts!

## Option 2: Use cURL (For Terminal Users)

```bash
# Step 1: Login and get token
TOKEN=$(curl -s -X POST https://smartserve-backend-dosp.onrender.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"YOUR_EMAIL","password":"YOUR_PASSWORD"}' \
  | grep -o '"token":"[^"]*' | cut -d'"' -f4)

# Step 2: Seed data
curl -X POST https://smartserve-backend-dosp.onrender.com/api/seed/demo-data \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN"
```

## What Gets Created

- ✅ 50 Kitchen users across 5 regions (Maharashtra, Delhi, Karnataka, Tamil Nadu, Gujarat)
- ✅ 25 NGO users for food redistribution
- ✅ 500 Food logs with realistic quantities (20-100 kg per item)
- ✅ 300 Surplus listings
- ✅ 240 Pickups showing redistribution activities
- ✅ 250 Audit logs for governance tracking

## Expected ESG Metrics

After seeding, your dashboard will show approximately:
- **Waste Reduced**: 15,000-25,000 kg
- **CO₂ Avoided**: 40,000-60,000 kg CO₂e
- **Biogas Energy**: 7,500-12,500 kWh
- **Water Saved**: 22-37 million liters
- **Pickups**: 240 redistributions
- **Beneficiaries**: Thousands served

## Troubleshooting

### "No ESG data available"
- Make sure you ran the seeder successfully
- Wait 30-60 seconds for Render to wake up
- Hard refresh the page (Ctrl+Shift+R or Cmd+Shift+R)
- Check browser console for errors

### "Login failed"
- Make sure you're using a government or admin account
- Check your email and password are correct
- Create a government user if you don't have one

### "Request timed out"
- This is normal for Render free tier cold start
- Just run the seeder again - it will work on the second try

## Need Help?

If the seed page doesn't work:
1. Check that Render backend is running: https://smartserve-backend-dosp.onrender.com/api/health
2. Make sure you have a government/admin account
3. Try using the cURL method instead
4. Check the browser console for error messages

## After Seeding

Your ESG Dashboard will be fully populated and ready to show to judges! 🎉

Navigate to: https://smartserve-nmims.web.app/government/esg
