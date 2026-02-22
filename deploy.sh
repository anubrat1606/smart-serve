#!/bin/bash

# ═══════════════════════════════════════════════════════════
# SmartServe Firebase Deployment Script
# ═══════════════════════════════════════════════════════════

set -e

echo "═══════════════════════════════════════════════════════"
echo "🚀 SmartServe Firebase Deployment"
echo "═══════════════════════════════════════════════════════"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Step 1: Check Firebase CLI
echo -e "\n${YELLOW}📋 Step 1: Checking prerequisites...${NC}"

if ! command -v firebase &> /dev/null; then
    echo -e "${RED}❌ Firebase CLI not found. Installing...${NC}"
    npm install -g firebase-tools
fi

echo -e "${GREEN}✅ Firebase CLI found: $(firebase --version)${NC}"

# Step 2: Login check
echo -e "\n${YELLOW}📋 Step 2: Firebase authentication...${NC}"
firebase login --interactive 2>/dev/null || true

# Step 3: Build frontend
echo -e "\n${YELLOW}📋 Step 3: Building frontend for production...${NC}"
cd frontend
npm install
npm run build
cd ..

echo -e "${GREEN}✅ Frontend built successfully${NC}"

# Step 4: Firebase project setup
echo -e "\n${YELLOW}📋 Step 4: Setting up Firebase project...${NC}"

# Check if .firebaserc has a real project ID
PROJECT_ID=$(cat .firebaserc | grep -o '"default": "[^"]*"' | cut -d'"' -f4)
if [ "$PROJECT_ID" = "smartserve-demo" ]; then
    echo -e "${YELLOW}⚠️  Default project ID detected. Please set your actual Firebase project:${NC}"
    echo "   1. Go to https://console.firebase.google.com"
    echo "   2. Create a new project (or use existing)"
    echo "   3. Enable Realtime Database"
    echo "   4. Run: firebase use --add"
    echo ""
    read -p "Enter your Firebase Project ID (or press Enter to continue with demo): " USER_PROJECT_ID
    if [ ! -z "$USER_PROJECT_ID" ]; then
        firebase use "$USER_PROJECT_ID"
        echo -e "${GREEN}✅ Using project: $USER_PROJECT_ID${NC}"
    fi
fi

# Step 5: Deploy database rules
echo -e "\n${YELLOW}📋 Step 5: Deploying Realtime Database rules...${NC}"
firebase deploy --only database 2>/dev/null || echo -e "${YELLOW}⚠️  Database rules deployment skipped (may need manual setup)${NC}"

# Step 6: Deploy hosting
echo -e "\n${YELLOW}📋 Step 6: Deploying to Firebase Hosting...${NC}"
firebase deploy --only hosting

echo ""
echo -e "${GREEN}═══════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}🎉 DEPLOYMENT COMPLETE!${NC}"
echo -e "${GREEN}═══════════════════════════════════════════════════════${NC}"
echo ""
echo "Your SmartServe app is now live on Firebase Hosting!"
echo ""
echo "📋 Next Steps:"
echo "   1. Set up Firebase Realtime Database in console"
echo "   2. Update frontend/.env with your Firebase config"
echo "   3. Update backend/.env with Firebase Admin credentials"
echo "   4. Deploy backend to your preferred service (Railway, Render, etc.)"
echo ""
echo "🔗 Firebase Console: https://console.firebase.google.com"
echo ""
