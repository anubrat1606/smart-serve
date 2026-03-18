# SmartServe Deployment Guide

## Architecture Overview

SmartServe uses a **split deployment** architecture:
- **Frontend** → Firebase Hosting (static SPA)
- **Backend** → Cloud service (Railway / Render / Fly.io / Docker)
- **Database** → MongoDB Atlas (cloud)
- **Realtime Sync** → Firebase Realtime Database

---

## Prerequisites

1. [Node.js](https://nodejs.org/) v18+
2. [Firebase CLI](https://firebase.google.com/docs/cli): `npm install -g firebase-tools`
3. A [Firebase project](https://console.firebase.google.com)
4. A [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

---

## Step 1: Firebase Project Setup

### 1.1 Create Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click "Add project" → name it (e.g., `smartserve-prod`)
3. Enable Google Analytics (optional)

### 1.2 Enable Realtime Database
1. In Firebase Console → Build → Realtime Database
2. Click "Create Database"
3. Choose your region (e.g., `us-central1`)
4. Start in **test mode** (we'll deploy rules later)

### 1.3 Get Firebase Web Config
1. Project Settings → General → Your apps → Add web app
2. Copy the `firebaseConfig` object
3. You'll use these values for frontend environment variables

### 1.4 Generate Service Account Key (for Backend)
1. Project Settings → Service Accounts
2. Click "Generate New Private Key"
3. Save the JSON file securely (never commit to git!)

---

## Step 2: Environment Configuration

### Frontend (`frontend/.env`)
```env
VITE_API_URL=https://your-backend-url.com/api
VITE_SOCKET_URL=https://your-backend-url.com

VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_DATABASE_URL=https://your-project-default-rtdb.firebaseio.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abc123
```

### Backend (`backend/.env`)
```env
PORT=5000
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/smartserve
JWT_SECRET=your-secure-jwt-secret-here

# Option A: Service Account JSON file path
FIREBASE_SERVICE_ACCOUNT_PATH=./serviceAccountKey.json

# Option B: Individual credentials
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxx@your-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_KEY\n-----END PRIVATE KEY-----"
FIREBASE_DATABASE_URL=https://your-project-default-rtdb.firebaseio.com
```

---

## Step 3: Deploy Frontend to Firebase Hosting

### Quick Deploy (Script)
```bash
./deploy.sh
```

### Manual Deploy
```bash
# Login to Firebase
firebase login

# Set your project
firebase use your-project-id

# Build frontend
cd frontend
npm install
npm run build
cd ..

# Deploy hosting + database rules
firebase deploy
```

After deployment, your frontend will be live at:
`https://your-project-id.web.app`

---

## Step 4: Deploy Backend

### Option A: Railway (Recommended)
1. Go to [railway.app](https://railway.app)
2. Connect your GitHub repo
3. Set root directory to `backend/`
4. Add environment variables from `backend/.env`
5. Deploy — Railway provides a public URL

### Option B: Render
1. Go to [render.com](https://render.com)
2. Create new Web Service
3. Set build command: `cd backend && npm install`
4. Set start command: `cd backend && node server.js`
5. Add environment variables
6. Deploy

### Option C: Docker (Self-hosted)
```bash
docker-compose up -d --build
```

The included `Dockerfile` and `docker-compose.yml` handle both frontend build and backend startup.

### Option D: Fly.io
```bash
cd backend
fly launch
fly secrets set MONGODB_URI="..." JWT_SECRET="..." FIREBASE_DATABASE_URL="..."
fly deploy
```

---

## Step 5: Update Frontend API URL

After backend is deployed, update the frontend to point to it:

1. Edit `frontend/.env`:
   ```
   VITE_API_URL=https://your-backend-url.com/api
   VITE_SOCKET_URL=https://your-backend-url.com
   ```
2. Rebuild and redeploy:
   ```bash
   cd frontend && npm run build && cd ..
   firebase deploy --only hosting
   ```

---

## Step 6: Seed Demo Data

```bash
cd backend
node seed-demo.js
```

This creates demo users, surplus listings, and 3 biogas plants (Delhi, Bangalore, Mumbai).

---

## Step 7: Deploy Database Rules

Firebase RTDB rules are in `database.rules.json`:

```bash
firebase deploy --only database
```

For production, update rules to require authentication:
```json
{
  "rules": {
    "orders": {
      ".read": "auth != null",
      ".write": "auth != null"
    }
  }
}
```

---

## Verifying Deployment

| Component | Check |
|-----------|-------|
| Frontend | Visit `https://your-project.web.app` |
| Backend API | `curl https://your-backend/api/auth/login` |
| Firebase RTDB | Check Firebase Console → Realtime Database |
| MongoDB | Check Atlas dashboard for connections |
| Socket.io | Open browser console, verify WS connection |

---

## Production Checklist

- [ ] MongoDB Atlas IP whitelist configured
- [ ] JWT_SECRET is a strong random string (32+ chars)
- [ ] Firebase service account key NOT committed to git
- [ ] CORS origins updated in `backend/server.js` for production domain
- [ ] Firebase RTDB rules restrict access to authenticated users
- [ ] SSL/HTTPS enabled on backend
- [ ] Environment variables set in all deployment services
- [ ] Biogas plant data seeded or manually added

---

## Troubleshooting

**Firebase RTDB not syncing:**
- Verify `FIREBASE_DATABASE_URL` is set in both frontend and backend
- Check Firebase Console → Realtime Database → Rules allow read/write
- Ensure `initFirebase()` logs success on backend startup

**Socket.io connection failing:**
- Update CORS in `server.js` to include your Firebase Hosting domain
- Verify `VITE_SOCKET_URL` points to correct backend URL

**Backend can't connect to MongoDB:**
- Whitelist `0.0.0.0/0` in Atlas for cloud deployment
- Verify `MONGODB_URI` connection string is correct

**Build fails:**
- Run `npm install` in both `frontend/` and `backend/`
- Ensure Node.js v18+ is installed
