# SmartServe - Food Waste Management Platform

SmartServe is a comprehensive full-stack platform that connects institutional kitchens with NGOs to redistribute surplus food, track environmental impact, and generate ESG compliance reports. The platform leverages AI-powered analytics and real-time tracking to maximize food redistribution efficiency and minimize waste.

## 🌟 Key Features

### Core Functionality
- **Multi-Role Authentication**: Secure Firebase-based authentication for Kitchen, NGO, Government, and Admin users
- **Surplus Food Management**: Kitchens can log surplus food and create redistribution listings
- **Real-Time Pickup Tracking**: Live GPS tracking of food transfers from kitchens to NGOs using Google Maps
- **ESG Dashboard**: Comprehensive Environmental, Social, and Governance metrics visualization
- **Smart Analytics**: AI-powered insights using Google Gemini for waste reduction recommendations

### Enhanced Features
- **Real-Time Notifications**: Socket.IO-powered instant notifications for pickup status updates
- **Compliance Monitoring**: Automated ESG compliance gap detection with AI-generated recommendations
- **Interactive Maps**: Google Maps integration with fallback to Leaflet for offline capability
- **Comprehensive Logging**: Winston-based structured logging with Docker support
- **Rate Limiting**: Intelligent API rate limiting to prevent abuse and manage external service quotas
- **Response Caching**: Smart caching of external API responses to reduce costs and improve performance

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- MongoDB 6.0+
- Firebase project with Authentication enabled
- (Optional) Google Gemini API key for AI analytics
- (Optional) Google Maps API key for real-time tracking

### Installation

1. **Clone the repository:**
```bash
git clone <repository-url>
cd smartserve
```

2. **Install dependencies:**
```bash
# Backend dependencies
cd backend
npm install

# Frontend dependencies
cd ../frontend
npm install
```

3. **Configure environment variables:**

Create `backend/.env`:
```bash
# Copy example and edit
cp ../.env.example .env
nano .env
```

Create `frontend/.env`:
```bash
# Copy example and edit
cp .env.example .env
nano .env
```

See [Environment Variables](#environment-variables) section for detailed configuration.

4. **Start MongoDB:**
```bash
# Using Docker
docker run -d -p 27017:27017 --name mongodb mongo:6.0

# Or use local MongoDB installation
mongod --dbpath /path/to/data
```

5. **Start the application:**
```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

6. **Access the application:**
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000
- API Health Check: http://localhost:5000/api/health

## 🐳 Docker Deployment

For containerized deployment using Docker Compose:

```bash
# Build and start all services
docker-compose up --build -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

See [Docker Documentation](./docs/DOCKER.md) for comprehensive Docker deployment guide.

## 📋 Environment Variables

### Backend Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/smartserve` |
| `JWT_SECRET` | JWT signing secret (min 32 chars) | `your-secure-secret-key-here` |
| `FIREBASE_PROJECT_ID` | Firebase project ID | `smartserve-12345` |
| `FIREBASE_CLIENT_EMAIL` | Firebase service account email | `firebase-adminsdk-xxxxx@project.iam.gserviceaccount.com` |
| `FIREBASE_PRIVATE_KEY` | Firebase private key | `"-----BEGIN PRIVATE KEY-----\n..."` |
| `PORT` | Backend server port | `5000` |

### Backend Optional Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `GEMINI_API_KEY` | Google Gemini API key for AI analytics | - |
| `GOOGLE_MAPS_API_KEY` | Google Maps API key for tracking | - |
| `NODE_ENV` | Environment mode | `development` |
| `LOG_LEVEL` | Logging level (error, warn, info, debug) | `info` |
| `FRONTEND_URL` | Frontend URL for CORS | `http://localhost:5173` |
| `DOCKER_ENV` | Docker environment flag | `false` |

### Frontend Required Variables

| Variable | Description |
|----------|-------------|
| `VITE_API_URL` | Backend API URL |
| `VITE_FIREBASE_API_KEY` | Firebase web API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase auth domain |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase messaging sender ID |
| `VITE_FIREBASE_APP_ID` | Firebase app ID |

### Frontend Optional Variables

| Variable | Description |
|----------|-------------|
| `VITE_GOOGLE_MAPS_API_KEY` | Google Maps API key for frontend maps |

See `.env.example` for complete configuration template with descriptions.

## 🏗️ Architecture

### Technology Stack

**Frontend:**
- React 18 with Vite
- React Router for navigation
- Socket.IO client for real-time features
- Google Maps React API
- Leaflet for map fallback
- Recharts for data visualization

**Backend:**
- Node.js with Express
- MongoDB with Mongoose ODM
- Firebase Admin SDK for authentication
- Socket.IO for real-time communication
- Winston for logging
- Google Gemini AI for analytics
- Google Maps API for routing

**Infrastructure:**
- Docker & Docker Compose
- MongoDB 6.0
- Nginx (production)

### System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend Layer                          │
│  Kitchen Dashboard │ NGO Dashboard │ Government Dashboard   │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   API Gateway Layer                         │
│         Express API Server │ Socket.IO Server               │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                    Service Layer                            │
│  Auth │ ESG │ Gemini AI │ Maps │ Notification │ Tracking   │
└─────────────────────────────────────────────────────────────┘
                            │
                ┌───────────┴───────────┐
                ▼                       ▼
┌──────────────────────┐    ┌──────────────────────┐
│   External Services  │    │     Data Layer       │
│  Firebase │ Gemini   │    │  MongoDB │ Cache     │
│  Google Maps         │    │  Logs                │
└──────────────────────┘    └──────────────────────┘
```

## 📚 User Roles

### Kitchen User
- Log food prepared, consumed, and wasted
- Create surplus food listings
- Track pickup requests and status
- View waste analytics and AI recommendations
- Monitor environmental impact

### NGO User
- Browse available surplus food listings
- Accept and manage pickup requests
- Track real-time pickup location
- View redistribution history
- Receive notifications for nearby surplus

### Government User
- Access ESG compliance dashboard
- Generate environmental and social impact reports
- Monitor compliance gaps and trends
- Set custom compliance targets by region
- Export reports in PDF/CSV formats
- View AI-generated compliance recommendations

### Admin User
- Full system access
- User management
- System configuration
- Seed demo data for testing

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/login` - User login with Firebase token
- `POST /api/auth/refresh` - Refresh JWT token
- `GET /api/auth/verify` - Verify JWT token

### Kitchen
- `GET /api/kitchen/dashboard` - Kitchen dashboard data
- `POST /api/kitchen/food-log` - Create food log entry
- `POST /api/kitchen/surplus` - Create surplus listing
- `GET /api/analytics/kitchen/insights` - AI-powered waste insights

### NGO
- `GET /api/ngo/dashboard` - NGO dashboard data
- `GET /api/ngo/surplus` - Browse available surplus
- `POST /api/ngo/accept-pickup` - Accept pickup request
- `GET /api/ngo/pickups` - View pickup history

### ESG & Compliance
- `GET /api/esg/dashboard` - ESG metrics dashboard
- `GET /api/esg/report` - Generate ESG report
- `POST /api/esg/compliance/targets` - Set compliance targets
- `GET /api/esg/compliance/trends` - View compliance trends
- `GET /api/esg/export` - Export report (PDF/CSV)

### Real-Time Tracking
- `POST /api/tracking/start` - Start tracking session
- `PUT /api/tracking/:id/location` - Update current location
- `POST /api/tracking/:id/complete` - Complete tracking
- `GET /api/tracking/history/:pickupId` - View tracking history

### Notifications
- `GET /api/notifications` - Get user notifications
- `PUT /api/notifications/:id/read` - Mark as read
- `PUT /api/notifications/read-all` - Mark all as read
- `DELETE /api/notifications/:id` - Delete notification

### System
- `GET /api/health` - Health check endpoint
- `POST /api/seed/esg-demo` - Seed demo data (admin only)
- `DELETE /api/seed/clear-demo` - Clear demo data (admin only)

See [API Documentation](./docs/API.md) for detailed endpoint specifications.

## 🧪 Testing

### Running Tests

```bash
# Backend unit tests
cd backend
npm test

# Backend property-based tests
npm run test:properties

# Frontend tests
cd frontend
npm test

# Test coverage
npm run test:coverage
```

### Test Structure

- **Unit Tests**: Test individual functions and modules
- **Property-Based Tests**: Validate universal correctness properties using fast-check
- **Integration Tests**: Test API endpoints with real database

## 📊 ESG Metrics

### Environmental Metrics
- **Total Waste Reduced**: Sum of surplus food redistributed (kg)
- **Carbon Emissions Avoided**: Waste reduced × emission factor (kg CO2)
- **Biogas Energy Generated**: Biogas waste × conversion factor (kWh)
- **Water Saved**: Waste reduced × water footprint factor (liters)

### Social Metrics
- **Meals Redistributed**: Count of completed pickups
- **People Served**: Meals redistributed × average serving size
- **NGO Partnerships**: Count of active NGO partners
- **Communities Reached**: Unique regions served

### Governance Metrics
- **Compliance Rate**: (Compliant actions / Total actions) × 100
- **Audit Completion**: (Completed audits / Required audits) × 100
- **Data Quality Score**: (Valid records / Total records) × 100
- **Average Response Time**: Mean time from listing to pickup (hours)

## 🔐 Security Features

- Firebase Authentication with JWT tokens
- Role-based access control (RBAC)
- API rate limiting to prevent abuse
- Input validation on all endpoints
- Secure environment variable management
- CORS configuration for production
- Comprehensive error logging without sensitive data exposure

## 🚦 Rate Limits

- **Gemini AI API**: 100 requests per hour per user
- **Google Maps API**: 500 requests per day
- **General API**: 1000 requests per 15 minutes

Rate limit responses include `Retry-After` header for client guidance.

## 📝 Logging

SmartServe uses Winston for structured logging:

- **Error logs**: `backend/logs/error.log`
- **Combined logs**: `backend/logs/combined.log`
- **Console output**: Colorized for development
- **Docker logs**: JSON format to stdout

Log levels: `error`, `warn`, `info`, `debug`

## 🐛 Troubleshooting

### Common Issues

**MongoDB Connection Failed:**
```bash
# Check MongoDB is running
mongosh --eval "db.adminCommand('ping')"

# Verify connection string in .env
echo $MONGODB_URI
```

**Firebase Authentication Error:**
```bash
# Verify Firebase credentials
node -e "console.log(process.env.FIREBASE_PROJECT_ID)"

# Check private key format (must include \n for newlines)
```

**Port Already in Use:**
```bash
# Find process using port 5000
lsof -i :5000

# Kill process or change PORT in .env
```

See [Troubleshooting Guide](./docs/TROUBLESHOOTING.md) for comprehensive solutions.

## 📖 Documentation

- [Docker Deployment Guide](./docs/DOCKER.md)
- [API Documentation](./docs/API.md)
- [Deployment Guide](./docs/DEPLOYMENT.md)
- [Troubleshooting Guide](./docs/TROUBLESHOOTING.md)
- [Quick Start Guide](./QUICK_START.md)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Firebase for authentication services
- Google Gemini AI for smart analytics
- Google Maps for real-time tracking
- MongoDB for database services
- The open-source community

## 📞 Support

For support and questions:
- Create an issue in the repository
- Check existing documentation
- Review troubleshooting guides

---

**Built with ❤️ to reduce food waste and create social impact**
