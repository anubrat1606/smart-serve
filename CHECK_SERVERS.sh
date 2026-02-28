#!/bin/bash

echo "🔍 Checking Server Status..."
echo ""

# Check backend
echo "Backend (Port 5001):"
if curl -s http://localhost:5001/health > /dev/null 2>&1; then
    echo "✅ Backend is responding"
else
    echo "⚠️  Backend health check failed, trying base URL..."
    if curl -s http://localhost:5001 > /dev/null 2>&1; then
        echo "✅ Backend is running"
    else
        echo "❌ Backend is not responding"
    fi
fi
echo ""

# Check frontend
echo "Frontend (Port 5173):"
if curl -s http://localhost:5173 > /dev/null 2>&1; then
    echo "✅ Frontend is responding"
else
    echo "❌ Frontend is not responding"
fi
echo ""

# Check if ports are in use
echo "Port Status:"
lsof -i :5001 | grep LISTEN && echo "✅ Port 5001 is in use" || echo "❌ Port 5001 is free"
lsof -i :5173 | grep LISTEN && echo "✅ Port 5173 is in use" || echo "❌ Port 5173 is free"
echo ""

echo "📝 Next Steps:"
echo "1. Open your browser manually"
echo "2. Navigate to: http://localhost:5173"
echo "3. If page doesn't load, check browser console for errors"
echo ""
echo "🔗 Quick Links:"
echo "   Frontend: http://localhost:5173"
echo "   Backend:  http://localhost:5001"
echo "   ESG Dashboard: http://localhost:5173/government/esg"
