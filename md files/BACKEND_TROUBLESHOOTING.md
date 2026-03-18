# Backend Server Troubleshooting Guide

## Current Status
❌ Backend server is NOT running on port 5001
❌ Login will fail because there's no API to connect to

## Quick Fix - Start Backend Manually

### Option 1: Start in Terminal
```bash
cd backend
node server.js
```

You should see:
```
✅ MongoDB Connected
🚀 Server running on port 5001
```

### Option 2: Use npm
```bash
cd backend
npm start
```

## Verify Backend is Running

Test the health endpoint:
```bash
curl http://localhost:5001/api/health
```

Expected response:
```json
{"status":"ok","timestamp":"2026-03-04T..."}
```

## Test Login Endpoint

```bash
curl -X POST http://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"kitchen1@demo.com","password":"demo123"}'
```

Expected: JSON response with token and user data

## Common Issues

### Issue: "ETIMEDOUT: connection timed out, read"
**Cause**: macOS file system security or antivirus blocking Node.js
**Fix**:
1. Disable antivirus temporarily
2. Move project out of Desktop folder
3. Run: `find backend -type f -exec xattr -c {} \;`

### Issue: "EADDRINUSE: port 5001 already in use"
**Fix**:
```bash
# Find and kill process on port 5001
lsof -ti:5001 | xargs kill -9
```

### Issue: "MongoDB connection failed"
**Fix**: Check `backend/.env` has correct MONGO_URI

### Issue: "Cannot find module"
**Fix**:
```bash
cd backend
rm -rf node_modules package-lock.json
npm install
```

## Frontend Configuration

Make sure frontend is pointing to correct backend URL.

Check `frontend/src/utils/api.js`:
```javascript
const API_URL = 'http://localhost:5001/api';
```

## Demo Users (After Backend is Running)

| Role | Email | Password |
|------|-------|----------|
| Kitchen | kitchen1@demo.com | demo123 |
| NGO | ngo1@demo.com | demo123 |
| Government | gov@demo.com | demo123 |

## Next Steps

1. ✅ Start backend server manually (see above)
2. ✅ Verify health endpoint responds
3. ✅ Try login again in webapp
4. ✅ Check browser console for errors (F12)

## If Still Not Working

Check browser console (F12) for specific error messages:
- "Network Error" = Backend not running
- "401 Unauthorized" = Wrong credentials
- "500 Internal Server Error" = Backend error (check terminal logs)
