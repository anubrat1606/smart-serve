# SmartServe Startup Guide

## Issue Detected
Your system is experiencing file system timeout errors (ETIMEDOUT) when Node.js tries to read files. This is typically caused by:
- Antivirus/security software
- macOS security settings
- File system issues

## Manual Startup Steps

### 1. Fix File System Permissions
```bash
# Clear extended attributes
cd backend
find . -type f -exec xattr -c {} \;
cd ..
```

### 2. Start Backend Server
```bash
cd backend
node server.js
```

Expected output:
```
✅ MongoDB Connected
🚀 Server running on port 5001
```

### 3. Start Frontend (in a new terminal)
```bash
cd frontend
npm run dev
```

Expected output:
```
VITE ready in XXX ms
Local: http://localhost:5173/
```

## Troubleshooting

### If backend won't start:
1. Check if MongoDB connection string is correct in `backend/.env`
2. Try: `npm install` in backend folder
3. Check Node.js version: `node --version` (should be v18+)

### If you see ETIMEDOUT errors:
1. Disable antivirus temporarily
2. Check macOS Security & Privacy settings
3. Try running from a different directory (not Desktop)
4. Restart your Mac

### If frontend won't start:
1. Try: `npm install` in frontend folder
2. Check if port 5173 is available
3. Clear browser cache

## Quick Test
Once both servers are running, visit:
- Frontend: http://localhost:5173
- Backend health: http://localhost:5001/api/health

## Demo Credentials
- Kitchen: kitchen1@demo.com / demo123
- NGO: ngo1@demo.com / demo123
- Government: gov@demo.com / demo123

## Fixes Applied
✅ Government dashboard compliance rate capped at 100%
