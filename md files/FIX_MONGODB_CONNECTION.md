# MongoDB Connection Issue - IP Whitelist

## Problem
The server cannot connect to MongoDB Atlas because your current IP address is not whitelisted.

## Error Message
```
MongoDB Connection Error: Could not connect to any servers in your MongoDB Atlas cluster. 
One common reason is that you're trying to access the database from an IP that isn't whitelisted.
```

## Solutions

### Option 1: Whitelist Your IP in MongoDB Atlas (Recommended)

1. Go to [MongoDB Atlas](https://cloud.mongodb.com/)
2. Select your project: `smartserve`
3. Click "Network Access" in the left sidebar
4. Click "Add IP Address"
5. Choose one of:
   - **Add Current IP Address** (most secure)
   - **Allow Access from Anywhere** (0.0.0.0/0) - for development only

### Option 2: Check Your Current IP

Run this command to see your current public IP:
```bash
curl -s https://api.ipify.org
```

Then add that IP to MongoDB Atlas Network Access.

### Option 3: Use Local MongoDB (Development Only)

If you have MongoDB installed locally:

1. Install MongoDB locally: `brew install mongodb-community`
2. Start MongoDB: `brew services start mongodb-community`
3. Update `backend/.env`:
   ```
   MONGO_URL=mongodb://localhost:27017/smartserve
   ```

## What Was Already Fixed

✅ **bcryptjs compatibility issue** - Upgraded from v2.4.3 to v3.0.3 to fix Node.js v25 incompatibility
✅ **MONGO_URI → MONGO_URL** - Fixed environment variable naming inconsistency
✅ **Environment validator** - Updated to check for MONGO_URL instead of MONGO_URI

## Next Steps

1. Fix the MongoDB Atlas IP whitelist issue using one of the options above
2. Restart the backend server: `npm start` (in backend directory)
3. Test Kitchen and NGO login pages

The Kitchen and NGO dashboards will work once MongoDB connection is established.
