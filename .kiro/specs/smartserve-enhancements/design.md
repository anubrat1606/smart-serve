# SmartServe Enhancements - Technical Design Document

## Overview

This design document specifies the technical architecture and implementation approach for enhancing the SmartServe food waste management platform. The enhancements address 15 key requirements spanning documentation improvements, authentication fixes, AI-powered analytics integration, real-time tracking, ESG compliance features, and operational improvements.

### Design Goals

1. Fix critical authentication issues for Kitchen and NGO dashboards
2. Integrate Gemini AI for smart analytics and ESG insights
3. Add Google Maps API for real-time pickup tracking
4. Enhance ESG dashboard with comprehensive metrics and compliance features
5. Implement robust error handling, logging, and rate limiting
6. Improve developer experience with documentation and demo data seeding
7. Maintain backward compatibility with existing features
8. Ensure scalability and performance for production deployment

### Scope

This design covers:
- Backend API enhancements (Node.js/Express)
- Frontend dashboard improvements (React/Vite)
- External API integrations (Gemini AI, Google Maps)
- Database schema extensions (MongoDB)
- Real-time communication enhancements (Socket.IO)
- DevOps improvements (Docker, environment validation)

Out of scope:
- Mobile application development
- Payment gateway integration
- Multi-language UI support (backend only)
- Advanced ML model training


## Architecture

### System Architecture Diagram

```mermaid
graph TB
    subgraph "Frontend Layer"
        KD[Kitchen Dashboard]
        ND[NGO Dashboard]
        GD[Government Dashboard]
        AD[Admin Dashboard]
    end
    
    subgraph "API Gateway Layer"
        API[Express API Server]
        WS[Socket.IO Server]
        RL[Rate Limiter]
    end
    
    subgraph "Service Layer"
        AS[Auth Service]
        ES[ESG Service]
        GS[Gemini AI Service]
        MS[Maps Service]
        NS[Notification Service]
        TS[Tracking Service]
    end
    
    subgraph "External Services"
        FA[Firebase Auth]
        GM[Gemini API]
        GMA[Google Maps API]
    end
    
    subgraph "Data Layer"
        DB[(MongoDB)]
        CACHE[Response Cache]
        LOGS[Log Storage]
    end
    
    KD --> API
    ND --> API
    GD --> API
    AD --> API
    
    KD --> WS
    ND --> WS
    
    API --> RL
    RL --> AS
    RL --> ES
    RL --> GS
    RL --> MS
    RL --> NS
    RL --> TS
    
    AS --> FA
    GS --> GM
    MS --> GMA
    
    AS --> DB
    ES --> DB
    NS --> DB
    TS --> DB
    
    GS --> CACHE
    MS --> CACHE
    
    API --> LOGS
    AS --> LOGS
    ES --> LOGS
    GS --> LOGS
```

### Component Architecture

The system follows a layered architecture pattern:

1. **Presentation Layer**: React-based dashboards with role-specific views
2. **API Layer**: RESTful endpoints with Socket.IO for real-time features
3. **Business Logic Layer**: Service modules handling domain logic
4. **Data Access Layer**: MongoDB with Mongoose ODM
5. **Integration Layer**: External API clients with error handling and caching


### Authentication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant API as Backend API
    participant FA as Firebase Auth
    participant DB as MongoDB
    
    U->>FE: Enter credentials
    FE->>FA: Authenticate with Firebase
    FA-->>FE: Firebase ID Token
    FE->>API: POST /api/auth/login + Firebase Token
    API->>FA: Verify Firebase Token
    FA-->>API: Token Valid + User Info
    API->>DB: Query User by email
    DB-->>API: User record with role
    API->>API: Generate JWT with role
    API-->>FE: JWT + User Data
    FE->>FE: Store JWT in localStorage
    FE->>FE: Redirect to role-specific dashboard
    
    Note over FE,API: Subsequent requests include JWT in Authorization header
    
    FE->>API: GET /api/kitchen/dashboard (with JWT)
    API->>API: Verify JWT + Extract role
    API->>API: Check role permissions
    API->>DB: Fetch dashboard data
    DB-->>API: Dashboard data
    API-->>FE: Dashboard response
```

### Real-Time Tracking Flow

```mermaid
sequenceDiagram
    participant K as Kitchen User
    participant N as NGO User
    participant FE as Frontend
    participant API as Backend API
    participant WS as Socket.IO
    participant GM as Google Maps API
    participant DB as MongoDB
    
    K->>FE: Create surplus listing
    FE->>API: POST /api/kitchen/surplus
    API->>DB: Save surplus listing
    API->>WS: Emit 'new_surplus' event
    WS-->>N: Notify nearby NGOs
    
    N->>FE: Accept pickup
    FE->>API: POST /api/ngo/accept-pickup
    API->>DB: Update listing status
    API->>WS: Emit 'pickup_accepted'
    WS-->>K: Notify kitchen
    
    N->>FE: Start pickup journey
    FE->>API: POST /api/tracking/start
    API->>GM: Get route and ETA
    GM-->>API: Route data
    API->>DB: Save tracking session
    API->>WS: Emit 'tracking_started'
    WS-->>K: Show live tracking
    WS-->>N: Show live tracking
    
    loop Every 30 seconds
        N->>FE: Update location
        FE->>WS: Send location update
        WS->>API: Process location
        API->>GM: Calculate updated ETA
        GM-->>API: New ETA
        API->>WS: Broadcast location update
        WS-->>K: Update map
        WS-->>N: Update map
    end
    
    N->>FE: Complete pickup
    FE->>API: POST /api/tracking/complete
    API->>DB: Update status
    API->>WS: Emit 'pickup_completed'
    WS-->>K: Notify completion
    WS-->>N: Notify completion
```


## Components and Interfaces

### 1. Authentication Service

**Purpose**: Handle user authentication with Firebase and JWT token management

**Module**: `backend/services/authService.js`

**Key Functions**:
```javascript
// Verify Firebase token and generate JWT
async function authenticateUser(firebaseToken, role)

// Validate JWT and extract user context
async function verifyJWT(token)

// Map Firebase errors to user-friendly messages
function mapAuthError(firebaseError)

// Refresh JWT token
async function refreshToken(userId)
```

**Error Handling**:
- Invalid credentials → "Invalid email or password"
- Account disabled → "Account has been disabled"
- Network error → "Network error - please check your connection"
- Service unavailable → "Authentication service temporarily unavailable"

**Dependencies**: Firebase Admin SDK, jsonwebtoken

---

### 2. Gemini AI Service

**Purpose**: Integrate Google Gemini API for smart analytics and ESG insights

**Module**: `backend/services/geminiService.js`

**Key Functions**:
```javascript
// Initialize Gemini client with API key
function initGeminiClient()

// Generate waste reduction insights for kitchens
async function generateWasteInsights(foodLogData)

// Generate ESG compliance recommendations
async function generateESGRecommendations(esgMetrics)

// Analyze waste patterns and predict trends
async function analyzeWastePatterns(historicalData)

// Generate smart analytics summary
async function generateAnalyticsSummary(aggregatedData)
```

**Configuration**:
```javascript
{
  apiKey: process.env.GEMINI_API_KEY,
  model: 'gemini-pro',
  maxTokens: 1024,
  temperature: 0.7,
  cacheTimeout: 3600000 // 1 hour
}
```

**Rate Limiting**: 100 requests per hour per user

**Caching Strategy**: Cache responses by data hash for 1 hour

---

### 3. Google Maps Service

**Purpose**: Provide real-time tracking and route calculation

**Module**: `backend/services/mapsService.js`

**Key Functions**:
```javascript
// Calculate route between two locations
async function calculateRoute(origin, destination)

// Get estimated time of arrival
async function getETA(origin, destination, currentLocation)

// Geocode address to coordinates
async function geocodeAddress(address)

// Reverse geocode coordinates to address
async function reverseGeocode(lat, lng)

// Calculate distance matrix for multiple locations
async function getDistanceMatrix(origins, destinations)
```

**Configuration**:
```javascript
{
  apiKey: process.env.GOOGLE_MAPS_API_KEY,
  units: 'metric',
  mode: 'driving',
  cacheTimeout: 300000 // 5 minutes
}
```

**Rate Limiting**: 500 requests per day

**Fallback**: Revert to Leaflet with static routes if API unavailable


### 4. ESG Service

**Purpose**: Calculate ESG metrics and generate compliance reports

**Module**: `backend/services/esgService.js`

**Key Functions**:
```javascript
// Calculate environmental metrics
async function calculateEnvironmentalMetrics(startDate, endDate, filters)

// Calculate social metrics
async function calculateSocialMetrics(startDate, endDate, filters)

// Calculate governance metrics
async function calculateGovernanceMetrics(startDate, endDate, filters)

// Generate comprehensive ESG report
async function generateESGReport(period, filters)

// Check compliance against thresholds
async function checkCompliance(metrics, thresholds)

// Get compliance trends over time
async function getComplianceTrends(period, region)

// Generate AI-powered recommendations
async function getComplianceRecommendations(metrics)
```

**Metrics Calculation**:

Environmental:
- Total waste reduced (kg) = Sum of surplus food redistributed
- Carbon emissions avoided (kg CO2) = Waste reduced × emission factor
- Biogas energy generated (kWh) = Biogas waste × conversion factor
- Water saved (liters) = Waste reduced × water footprint factor

Social:
- Meals redistributed = Count of completed pickups
- People served = Meals redistributed × average serving size
- NGO partnerships = Count of active NGO partners
- Communities reached = Unique regions served

Governance:
- Compliance rate (%) = (Compliant actions / Total actions) × 100
- Audit completion (%) = (Completed audits / Required audits) × 100
- Data quality score (%) = (Valid records / Total records) × 100
- Average response time (hours) = Mean time from listing to pickup

---

### 5. Notification Service

**Purpose**: Manage real-time notifications via Socket.IO and database persistence

**Module**: `backend/services/notificationService.js`

**Key Functions**:
```javascript
// Create and send notification
async function sendNotification(userId, type, title, message, data)

// Broadcast to multiple users
async function broadcastNotification(userIds, type, title, message, data)

// Get user notifications with pagination
async function getUserNotifications(userId, page, limit)

// Mark notification as read
async function markAsRead(notificationId, userId)

// Mark all notifications as read
async function markAllAsRead(userId)

// Get unread count
async function getUnreadCount(userId)

// Delete notification
async function deleteNotification(notificationId, userId)
```

**Notification Types**:
- `surplus_matched`: New surplus food available nearby
- `pickup_accepted`: NGO accepted pickup request
- `pickup_status`: Status update during pickup
- `delivery_complete`: Pickup completed successfully
- `system`: System announcements
- `safety_alert`: Food safety warnings


### 6. Tracking Service

**Purpose**: Manage real-time pickup tracking sessions

**Module**: `backend/services/trackingService.js`

**Key Functions**:
```javascript
// Start tracking session
async function startTracking(pickupId, ngoUserId, kitchenLocation, ngoLocation)

// Update current location
async function updateLocation(trackingId, currentLocation)

// Calculate and update ETA
async function updateETA(trackingId)

// Complete tracking session
async function completeTracking(trackingId)

// Get active tracking session
async function getActiveTracking(pickupId)

// Get tracking history
async function getTrackingHistory(pickupId)
```

**Tracking Data Structure**:
```javascript
{
  trackingId: String,
  pickupId: ObjectId,
  ngoUserId: ObjectId,
  kitchenLocation: { lat: Number, lng: Number },
  ngoLocation: { lat: Number, lng: Number },
  currentLocation: { lat: Number, lng: Number },
  route: [{ lat: Number, lng: Number }],
  estimatedArrival: Date,
  status: 'active' | 'completed' | 'cancelled',
  locationHistory: [{ location: {}, timestamp: Date }],
  startedAt: Date,
  completedAt: Date
}
```

---

### 7. Rate Limiter Middleware

**Purpose**: Prevent API abuse and manage external service quotas

**Module**: `backend/middleware/rateLimiter.js`

**Implementation**:
```javascript
// In-memory rate limiter with sliding window
const rateLimitStore = new Map();

function rateLimiter(options) {
  return (req, res, next) => {
    const key = `${req.user.id}:${options.endpoint}`;
    const now = Date.now();
    const windowStart = now - options.windowMs;
    
    // Get request history
    let requests = rateLimitStore.get(key) || [];
    
    // Remove old requests outside window
    requests = requests.filter(time => time > windowStart);
    
    // Check limit
    if (requests.length >= options.max) {
      const oldestRequest = requests[0];
      const retryAfter = Math.ceil((oldestRequest + options.windowMs - now) / 1000);
      
      return res.status(429).json({
        success: false,
        message: 'Rate limit exceeded. Please try again later.',
        retryAfter
      });
    }
    
    // Add current request
    requests.push(now);
    rateLimitStore.set(key, requests);
    
    next();
  };
}
```

**Rate Limit Configuration**:
```javascript
{
  geminiAPI: {
    max: 100,
    windowMs: 3600000, // 1 hour
    endpoint: 'gemini'
  },
  googleMapsAPI: {
    max: 500,
    windowMs: 86400000, // 24 hours
    endpoint: 'maps'
  },
  general: {
    max: 1000,
    windowMs: 900000, // 15 minutes
    endpoint: 'api'
  }
}
```


### 8. Logger Service

**Purpose**: Comprehensive error and activity logging

**Module**: `backend/services/loggerService.js`

**Implementation**:
```javascript
const winston = require('winston');
const path = require('path');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    // Error logs
    new winston.transports.File({
      filename: path.join(__dirname, '../logs/error.log'),
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),
    // Combined logs
    new winston.transports.File({
      filename: path.join(__dirname, '../logs/combined.log'),
      maxsize: 5242880,
      maxFiles: 5
    }),
    // Console output
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// Docker environment: output to stdout
if (process.env.DOCKER_ENV === 'true') {
  logger.clear();
  logger.add(new winston.transports.Console({
    format: winston.format.json()
  }));
}
```

**Log Levels and Usage**:
- `error`: System errors, exceptions, failed operations
- `warn`: Deprecated features, rate limit warnings, validation failures
- `info`: API requests, authentication events, business operations
- `debug`: Detailed debugging information, variable states

**Structured Logging Format**:
```javascript
{
  timestamp: '2024-01-15T10:30:00.000Z',
  level: 'info',
  message: 'User authenticated successfully',
  userId: '507f1f77bcf86cd799439011',
  email: 'user@example.com',
  role: 'kitchen',
  ip: '192.168.1.1',
  userAgent: 'Mozilla/5.0...'
}
```

---

### 9. Environment Validator

**Purpose**: Validate required environment variables on startup

**Module**: `backend/utils/envValidator.js`

**Implementation**:
```javascript
function validateEnvironment() {
  const required = [
    'MONGODB_URI',
    'JWT_SECRET',
    'FIREBASE_PROJECT_ID',
    'FIREBASE_PRIVATE_KEY',
    'FIREBASE_CLIENT_EMAIL',
    'PORT'
  ];
  
  const optional = [
    'GEMINI_API_KEY',
    'GOOGLE_MAPS_API_KEY',
    'FRONTEND_URL',
    'NODE_ENV',
    'LOG_LEVEL'
  ];
  
  const missing = [];
  const warnings = [];
  
  // Check required variables
  for (const key of required) {
    if (!process.env[key]) {
      missing.push(key);
    }
  }
  
  // Validate JWT_SECRET length
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
    missing.push('JWT_SECRET (must be at least 32 characters)');
  }
  
  // Validate MongoDB URI format
  if (process.env.MONGODB_URI && !process.env.MONGODB_URI.startsWith('mongodb')) {
    missing.push('MONGODB_URI (invalid format)');
  }
  
  // Check optional but recommended
  for (const key of optional) {
    if (!process.env[key]) {
      warnings.push(key);
    }
  }
  
  // Report results
  if (missing.length > 0) {
    console.error('❌ Missing required environment variables:');
    missing.forEach(key => console.error(`   - ${key}`));
    console.error('\nPlease check .env.example for reference');
    process.exit(1);
  }
  
  if (warnings.length > 0) {
    console.warn('⚠️  Optional environment variables not set:');
    warnings.forEach(key => console.warn(`   - ${key}`));
    console.warn('Some features may be disabled\n');
  }
  
  console.log('✅ Environment validation passed\n');
}
```


### 10. Response Cache Service

**Purpose**: Cache external API responses to reduce costs and improve performance

**Module**: `backend/services/cacheService.js`

**Implementation**:
```javascript
const NodeCache = require('node-cache');

class CacheService {
  constructor() {
    this.cache = new NodeCache({
      stdTTL: 3600, // 1 hour default
      checkperiod: 600, // Check for expired keys every 10 minutes
      useClones: false
    });
  }
  
  // Generate cache key from data
  generateKey(prefix, data) {
    const crypto = require('crypto');
    const hash = crypto.createHash('md5')
      .update(JSON.stringify(data))
      .digest('hex');
    return `${prefix}:${hash}`;
  }
  
  // Get cached value
  get(key) {
    return this.cache.get(key);
  }
  
  // Set cached value with optional TTL
  set(key, value, ttl) {
    return this.cache.set(key, value, ttl);
  }
  
  // Delete cached value
  del(key) {
    return this.cache.del(key);
  }
  
  // Clear all cache
  flush() {
    return this.cache.flushAll();
  }
  
  // Get cache statistics
  getStats() {
    return this.cache.getStats();
  }
}
```

**Cache Strategy**:
- Gemini API responses: 1 hour TTL, keyed by data hash
- Google Maps routes: 5 minutes TTL, keyed by origin/destination
- ESG metrics: 15 minutes TTL, keyed by date range and filters
- User analytics: 30 minutes TTL, keyed by userId and date range


## Data Models

### Extended Notification Model

```javascript
const notificationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: [
      'surplus_matched',
      'pickup_accepted',
      'pickup_status',
      'delivery_complete',
      'system',
      'safety_alert',
      'compliance_alert'  // NEW
    ],
    required: true
  },
  title: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  data: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  read: {
    type: Boolean,
    default: false
  },
  priority: {  // NEW
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  expiresAt: {  // NEW
    type: Date,
    default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
  }
}, {
  timestamps: true
});

notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
```

### New Tracking Session Model

```javascript
const trackingSessionSchema = new mongoose.Schema({
  trackingId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  pickupId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SurplusListing',
    required: true
  },
  ngoUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  kitchenUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  kitchenLocation: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: [Number] // [longitude, latitude]
  },
  ngoLocation: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: [Number]
  },
  currentLocation: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: [Number]
  },
  route: {
    type: [[Number]], // Array of [longitude, latitude] pairs
    default: []
  },
  estimatedArrival: {
    type: Date
  },
  actualArrival: {
    type: Date
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'cancelled'],
    default: 'active'
  },
  locationHistory: [{
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: [Number]
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    speed: Number, // km/h
    accuracy: Number // meters
  }],
  distanceTraveled: {
    type: Number, // kilometers
    default: 0
  },
  startedAt: {
    type: Date,
    default: Date.now
  },
  completedAt: {
    type: Date
  }
}, {
  timestamps: true
});

trackingSessionSchema.index({ pickupId: 1 });
trackingSessionSchema.index({ status: 1, startedAt: -1 });
trackingSessionSchema.index({ kitchenLocation: '2dsphere' });
trackingSessionSchema.index({ currentLocation: '2dsphere' });
```


### Extended ESG Report Model

```javascript
const esgReportSchema = new mongoose.Schema({
  reportId: {
    type: String,
    required: true,
    unique: true
  },
  period: {
    type: String,
    enum: ['monthly', 'quarterly', 'annual'],
    required: true
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  generatedAt: {
    type: Date,
    default: Date.now
  },
  generatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  language: {
    type: String,
    enum: ['en', 'es', 'fr'],
    default: 'en'
  },
  filters: {
    region: String,
    institutionType: String,
    kitchenIds: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }]
  },
  metrics: {
    environmental: {
      totalWasteReduced: Number,
      carbonEmissionsAvoided: Number,
      biogasEnergyGenerated: Number,
      waterSaved: Number,
      breakdown: [{
        category: String,
        value: Number,
        unit: String
      }]
    },
    social: {
      mealsRedistributed: Number,
      peopleServed: Number,
      ngoPartnerships: Number,
      communitiesReached: Number,
      breakdown: [{
        ngoId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User'
        },
        mealsProvided: Number,
        region: String
      }]
    },
    governance: {
      complianceRate: Number,
      auditCompletion: Number,
      dataQualityScore: Number,
      averageResponseTime: Number,
      issuesResolved: Number
    }
  },
  compliance: {  // NEW
    status: {
      type: String,
      enum: ['compliant', 'warning', 'non_compliant'],
      default: 'compliant'
    },
    threshold: {
      type: Number,
      default: 85
    },
    gaps: [{
      category: String,
      description: String,
      severity: {
        type: String,
        enum: ['low', 'medium', 'high']
      }
    }],
    trends: [{
      period: String,
      complianceRate: Number,
      timestamp: Date
    }]
  },
  aiInsights: {  // NEW
    recommendations: [String],
    predictions: [{
      metric: String,
      predictedValue: Number,
      confidence: Number,
      timeframe: String
    }],
    generatedAt: Date
  },
  checksum: {
    type: String,
    required: true
  },
  downloadUrl: String,
  expiresAt: Date,
  status: {
    type: String,
    enum: ['generating', 'completed', 'failed'],
    default: 'generating'
  }
}, {
  timestamps: true
});

esgReportSchema.index({ reportId: 1 }, { unique: true });
esgReportSchema.index({ generatedAt: -1 });
esgReportSchema.index({ 'filters.region': 1, period: 1 });
esgReportSchema.index({ status: 1 });
esgReportSchema.index({ 'compliance.status': 1 });
```


### New Analytics Cache Model

```javascript
const analyticsCacheSchema = new mongoose.Schema({
  cacheKey: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  dataType: {
    type: String,
    enum: ['waste_insights', 'esg_recommendations', 'waste_patterns', 'analytics_summary'],
    required: true
  },
  inputData: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  result: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  expiresAt: {
    type: Date,
    required: true,
    index: true
  },
  hitCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

analyticsCacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
analyticsCacheSchema.index({ userId: 1, dataType: 1 });
```

### New API Usage Log Model

```javascript
const apiUsageLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  apiService: {
    type: String,
    enum: ['gemini', 'google_maps'],
    required: true
  },
  endpoint: {
    type: String,
    required: true
  },
  requestData: {
    type: mongoose.Schema.Types.Mixed
  },
  responseStatus: {
    type: String,
    enum: ['success', 'error', 'rate_limited'],
    required: true
  },
  responseTime: {
    type: Number, // milliseconds
    required: true
  },
  errorMessage: String,
  tokensUsed: Number, // For Gemini API
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  }
}, {
  timestamps: true
});

apiUsageLogSchema.index({ userId: 1, timestamp: -1 });
apiUsageLogSchema.index({ apiService: 1, timestamp: -1 });
apiUsageLogSchema.index({ responseStatus: 1 });
```


## Correctness Properties

A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.

### Property Reflection

After analyzing all acceptance criteria, several redundancies were identified:

- Requirements 3.x and 4.x (Kitchen and NGO authentication) test the same authentication mechanism with different roles - these can be combined into role-agnostic properties
- Requirements 6.3, 6.4, 9.2, 9.3 repeat the same Gemini API integration patterns - can be consolidated
- Requirements 6.7 and 12.4 both test API response caching - can be combined
- Requirements 5.2, 5.3, 5.4 all test ESG metric calculation - can be combined into one comprehensive property
- Requirements 10.2-10.5 are specific examples of the general error mapping property 10.1

The following properties represent the unique, non-redundant correctness requirements:

### Property 1: Authentication with Role-Based JWT Generation

For any user with valid credentials and a specific role (kitchen, ngo, government, admin), when they authenticate via Firebase, the system should generate a JWT token containing their correct role and user information.

**Validates: Requirements 3.1, 3.2, 4.1, 4.2**

### Property 2: Role-Based Dashboard Routing

For any valid JWT token, the system should redirect the user to the dashboard corresponding to their role (kitchen → Kitchen Dashboard, ngo → NGO Dashboard, etc.).

**Validates: Requirements 3.3, 4.3**

### Property 3: Authentication Error Messaging

For any authentication failure, the system should return a user-friendly error message without exposing sensitive details, and the error should be logged on the backend.

**Validates: Requirements 3.4, 4.4, 10.1, 10.6, 10.7**

### Property 4: Session Persistence Round-Trip

For any authenticated user, storing their session and then retrieving it (such as after a page refresh) should preserve their authentication state and user context.

**Validates: Requirements 3.5, 4.5**

### Property 5: Role Permission Validation

For any authenticated user attempting to access a protected resource, the system should validate that their role has the required permissions before granting access.

**Validates: Requirements 3.6, 4.6**

### Property 6: ESG Metrics Calculation

For any set of Food_Log records within a date range, the ESG Reporter should calculate all three metric categories (environmental, social, governance) with mathematically correct aggregations based on the defined formulas.

**Validates: Requirements 5.2, 5.3, 5.4**

### Property 7: ESG Data Filtering

For any ESG query with filters (region, institution type, kitchen IDs), the system should return metrics calculated only from records matching all specified filters. For queries without filters, all kitchen data should be included.

**Validates: Requirements 5.8**

### Property 8: ESG Error Handling

For any error during ESG metric calculation, the system should log the error with full context and return a descriptive error response to the client.

**Validates: Requirements 5.6**

### Property 9: External API Request-Response Flow

For any request to an external API (Gemini or Google Maps), the system should send properly formatted data, handle the response correctly, and log the interaction with request/response details and timing.

**Validates: Requirements 6.3, 6.4, 9.2, 9.3, 15.4**

### Property 10: External API Error Handling with Fallback

For any external API request that fails, the system should log the error, display a user-friendly fallback message, and (for Google Maps) fall back to Leaflet implementation.

**Validates: Requirements 6.5, 8.7**

### Property 11: API Response Caching Round-Trip

For any external API request, if the same request (identified by data hash) is made within the cache TTL period, the system should return the cached response without making a new external API call.

**Validates: Requirements 6.7, 12.4**

### Property 12: Rate Limiting Enforcement

For any user making requests to a rate-limited endpoint, when they exceed the configured limit (100/hour for Gemini, 500/day for Maps), the system should return a 429 status code with retry-after header, log the violation, and display a user-friendly message.

**Validates: Requirements 6.6, 12.1, 12.2, 12.3, 12.5, 12.6**

### Property 13: Compliance Gap Detection

For any set of ESG metrics, the system should identify compliance gaps by comparing actual values against thresholds (default 85%) and categorize gaps by severity.

**Validates: Requirements 7.1**

### Property 14: Compliance Threshold Alerts

For any compliance rate below the configured threshold (default 85%), the system should generate an alert notification.

**Validates: Requirements 7.4**

### Property 15: Compliance Target Round-Trip

For any region and custom compliance target set by a Government_User, storing the target and then retrieving it should return the same value.

**Validates: Requirements 7.5**

### Property 16: Report Export Format Preservation

For any compliance report, exporting it to PDF or CSV format should preserve all essential data fields and maintain data integrity.

**Validates: Requirements 7.6**

### Property 17: Real-Time Pickup Status Broadcasting

For any pickup status change (scheduled, accepted, in-progress, completed), the system should broadcast the update via Socket.IO to all relevant parties (kitchen and NGO users) within 1 second.

**Validates: Requirements 8.4, 13.2, 13.3, 13.4**

### Property 18: Route and ETA Calculation

For any pickup with origin and destination coordinates, the system should calculate a valid route and estimated time of arrival using Google Maps API, and update the ETA as the current location changes.

**Validates: Requirements 8.3, 8.5**

### Property 19: Notification Persistence Round-Trip

For any notification sent to a user, the notification should be persisted in MongoDB and retrievable in the user's notification history.

**Validates: Requirements 13.6**

### Property 20: Notification Read State Update

For any notification, marking it as read should update its read status to true, and this change should be reflected in subsequent queries.

**Validates: Requirements 13.7**

### Property 21: Nearby NGO Notification Delivery

For any surplus listing created by a kitchen, the system should identify all NGO users within a configurable radius and send them notifications about the new surplus.

**Validates: Requirements 13.1**

### Property 22: Environment Variable Validation

For any required environment variable, if it is missing or invalid (e.g., JWT_SECRET too short, MongoDB URI malformed), the system should log a descriptive error and exit with a non-zero status code during startup.

**Validates: Requirements 14.1, 14.2, 14.3, 14.4, 14.5**

### Property 23: Structured Error Logging

For any error occurring in the backend, the system should log it with all required fields (timestamp, user context, stack trace, error message) in a structured JSON format.

**Validates: Requirements 15.1**

### Property 24: API Request Logging

For any API request received by the backend, the system should log the request with method, path, status code, response time, and user context.

**Validates: Requirements 15.2**

### Property 25: Authentication Failure Logging

For any authentication failure, the system should log the attempted email (not password), failure reason, timestamp, and IP address.

**Validates: Requirements 15.3**


## Error Handling

### Error Handling Strategy

The system implements a layered error handling approach:

1. **Input Validation Layer**: Validate all inputs at API boundaries
2. **Business Logic Layer**: Handle domain-specific errors with meaningful messages
3. **Integration Layer**: Handle external service failures with fallbacks
4. **Global Error Handler**: Catch unhandled errors and log them

### Error Categories

#### 1. Authentication Errors

```javascript
const authErrorMap = {
  'auth/invalid-email': 'Invalid email address format',
  'auth/user-disabled': 'Account has been disabled',
  'auth/user-not-found': 'Invalid email or password',
  'auth/wrong-password': 'Invalid email or password',
  'auth/too-many-requests': 'Too many failed attempts. Please try again later',
  'auth/network-request-failed': 'Network error - please check your connection',
  'auth/internal-error': 'Authentication service temporarily unavailable'
};

function mapAuthError(firebaseError) {
  const message = authErrorMap[firebaseError.code] || 'Authentication failed';
  logger.error('Authentication error', {
    code: firebaseError.code,
    message: firebaseError.message,
    timestamp: new Date().toISOString()
  });
  return { success: false, message };
}
```

#### 2. External API Errors

```javascript
async function handleExternalAPIError(service, error, fallbackData = null) {
  logger.error(`${service} API error`, {
    service,
    error: error.message,
    stack: error.stack,
    timestamp: new Date().toISOString()
  });
  
  // Log to API usage tracking
  await APIUsageLog.create({
    apiService: service.toLowerCase(),
    endpoint: error.endpoint || 'unknown',
    responseStatus: 'error',
    errorMessage: error.message,
    responseTime: error.responseTime || 0,
    timestamp: new Date()
  });
  
  // Return fallback or error response
  if (fallbackData) {
    return {
      success: true,
      data: fallbackData,
      fallback: true,
      message: `Using fallback data due to ${service} unavailability`
    };
  }
  
  return {
    success: false,
    message: `Unable to fetch data from ${service}. Please try again later.`
  };
}
```

#### 3. Rate Limit Errors

```javascript
function handleRateLimitError(endpoint, retryAfter) {
  logger.warn('Rate limit exceeded', {
    endpoint,
    retryAfter,
    timestamp: new Date().toISOString()
  });
  
  return {
    success: false,
    statusCode: 429,
    message: 'Rate limit exceeded. Please try again later.',
    retryAfter
  };
}
```

#### 4. Database Errors

```javascript
function handleDatabaseError(operation, error) {
  logger.error('Database error', {
    operation,
    error: error.message,
    stack: error.stack,
    timestamp: new Date().toISOString()
  });
  
  // Don't expose internal database errors to clients
  return {
    success: false,
    message: 'A database error occurred. Please try again.'
  };
}
```

#### 5. Validation Errors

```javascript
function handleValidationError(field, message) {
  return {
    success: false,
    statusCode: 400,
    message: `Validation error: ${message}`,
    field
  };
}
```

### Global Error Handler Middleware

```javascript
app.use((err, req, res, next) => {
  // Log the error
  logger.error('Unhandled error', {
    error: err.message,
    stack: err.stack,
    method: req.method,
    path: req.path,
    userId: req.user?.id,
    timestamp: new Date().toISOString()
  });
  
  // Determine status code
  const statusCode = err.statusCode || 500;
  
  // Send error response
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});
```

### Retry Logic for External APIs

```javascript
async function retryWithBackoff(fn, maxRetries = 3, baseDelay = 1000) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (attempt === maxRetries) throw error;
      
      const delay = baseDelay * Math.pow(2, attempt - 1);
      logger.warn(`Retry attempt ${attempt}/${maxRetries} after ${delay}ms`, {
        error: error.message
      });
      
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}
```


## Testing Strategy

### Dual Testing Approach

The testing strategy employs both unit tests and property-based tests to ensure comprehensive coverage:

- **Unit tests**: Verify specific examples, edge cases, error conditions, and integration points
- **Property-based tests**: Verify universal properties across all inputs through randomization

Both approaches are complementary and necessary. Unit tests catch concrete bugs in specific scenarios, while property-based tests verify general correctness across a wide input space.

### Property-Based Testing Framework

**Library**: `fast-check` for JavaScript/Node.js

**Configuration**:
```javascript
// jest.config.js
module.exports = {
  testEnvironment: 'node',
  coveragePathIgnorePatterns: ['/node_modules/'],
  testMatch: ['**/__tests__/**/*.test.js'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js']
};

// jest.setup.js
const fc = require('fast-check');

// Configure fast-check globally
fc.configureGlobal({
  numRuns: 100, // Minimum 100 iterations per property test
  verbose: true,
  seed: Date.now()
});
```

### Property Test Examples

#### Property 1: Authentication with Role-Based JWT Generation

```javascript
// __tests__/properties/auth.property.test.js
const fc = require('fast-check');
const { authenticateUser, verifyJWT } = require('../../services/authService');

describe('Property: Authentication with Role-Based JWT Generation', () => {
  /**
   * Feature: smartserve-enhancements, Property 1:
   * For any user with valid credentials and a specific role, when they authenticate
   * via Firebase, the system should generate a JWT token containing their correct
   * role and user information.
   */
  it('should generate JWT with correct role for any valid user', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          email: fc.emailAddress(),
          uid: fc.uuid(),
          role: fc.constantFrom('kitchen', 'ngo', 'government', 'admin'),
          name: fc.string({ minLength: 1, maxLength: 50 })
        }),
        async (userData) => {
          // Mock Firebase token verification
          const mockFirebaseToken = 'mock-firebase-token';
          
          // Authenticate user
          const result = await authenticateUser(mockFirebaseToken, userData.role);
          
          // Verify JWT contains correct role
          const decoded = await verifyJWT(result.token);
          
          expect(decoded.role).toBe(userData.role);
          expect(decoded.email).toBe(userData.email);
          expect(decoded.uid).toBe(userData.uid);
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

#### Property 6: ESG Metrics Calculation

```javascript
// __tests__/properties/esg.property.test.js
describe('Property: ESG Metrics Calculation', () => {
  /**
   * Feature: smartserve-enhancements, Property 6:
   * For any set of Food_Log records within a date range, the ESG Reporter should
   * calculate all three metric categories with mathematically correct aggregations.
   */
  it('should calculate correct ESG metrics for any food log data', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.record({
            kitchenId: fc.uuid(),
            wasteReduced: fc.float({ min: 0, max: 1000 }),
            mealsRedistributed: fc.integer({ min: 0, max: 500 }),
            timestamp: fc.date({ min: new Date('2024-01-01'), max: new Date() })
          }),
          { minLength: 1, maxLength: 100 }
        ),
        async (foodLogs) => {
          const startDate = new Date('2024-01-01');
          const endDate = new Date();
          
          const metrics = await calculateESGMetrics(foodLogs, startDate, endDate);
          
          // Verify environmental metrics
          const expectedWasteReduced = foodLogs.reduce((sum, log) => sum + log.wasteReduced, 0);
          expect(metrics.environmental.totalWasteReduced).toBeCloseTo(expectedWasteReduced, 2);
          
          // Verify social metrics
          const expectedMeals = foodLogs.reduce((sum, log) => sum + log.mealsRedistributed, 0);
          expect(metrics.social.mealsRedistributed).toBe(expectedMeals);
          
          // Verify governance metrics exist
          expect(metrics.governance.complianceRate).toBeGreaterThanOrEqual(0);
          expect(metrics.governance.complianceRate).toBeLessThanOrEqual(100);
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

#### Property 11: API Response Caching Round-Trip

```javascript
// __tests__/properties/cache.property.test.js
describe('Property: API Response Caching Round-Trip', () => {
  /**
   * Feature: smartserve-enhancements, Property 11:
   * For any external API request, if the same request is made within the cache TTL
   * period, the system should return the cached response without making a new call.
   */
  it('should return cached response for duplicate requests within TTL', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          userId: fc.uuid(),
          dataType: fc.constantFrom('waste_insights', 'esg_recommendations'),
          inputData: fc.object()
        }),
        async (requestData) => {
          const cacheService = new CacheService();
          const mockAPIResponse = { insights: ['insight1', 'insight2'] };
          
          // First request - should call API
          const key = cacheService.generateKey(requestData.dataType, requestData.inputData);
          cacheService.set(key, mockAPIResponse, 3600);
          
          // Second request - should return cached
          const cachedResult = cacheService.get(key);
          
          expect(cachedResult).toEqual(mockAPIResponse);
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

#### Property 12: Rate Limiting Enforcement

```javascript
// __tests__/properties/rateLimit.property.test.js
describe('Property: Rate Limiting Enforcement', () => {
  /**
   * Feature: smartserve-enhancements, Property 12:
   * For any user making requests to a rate-limited endpoint, when they exceed the
   * configured limit, the system should return a 429 status code.
   */
  it('should enforce rate limits for any user exceeding quota', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          userId: fc.uuid(),
          requestCount: fc.integer({ min: 101, max: 200 })
        }),
        async ({ userId, requestCount }) => {
          const rateLimiter = createRateLimiter({ max: 100, windowMs: 3600000 });
          
          let blockedCount = 0;
          
          for (let i = 0; i < requestCount; i++) {
            const req = { user: { id: userId } };
            const res = {
              status: jest.fn().mockReturnThis(),
              json: jest.fn()
            };
            const next = jest.fn();
            
            await rateLimiter(req, res, next);
            
            if (res.status.mock.calls.length > 0) {
              expect(res.status).toHaveBeenCalledWith(429);
              blockedCount++;
            }
          }
          
          // Should block all requests after 100
          expect(blockedCount).toBe(requestCount - 100);
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

### Unit Test Strategy

Unit tests focus on:

1. **Specific Examples**: Test concrete scenarios with known inputs/outputs
2. **Edge Cases**: Empty data, boundary values, null/undefined handling
3. **Error Conditions**: Invalid inputs, network failures, timeout scenarios
4. **Integration Points**: Component interactions, database operations, API calls

**Example Unit Tests**:

```javascript
// __tests__/unit/authService.test.js
describe('Auth Service - Unit Tests', () => {
  describe('Error Mapping', () => {
    it('should map invalid-email error to user-friendly message', () => {
      const error = { code: 'auth/invalid-email' };
      const result = mapAuthError(error);
      expect(result.message).toBe('Invalid email address format');
    });
    
    it('should map user-disabled error to user-friendly message', () => {
      const error = { code: 'auth/user-disabled' };
      const result = mapAuthError(error);
      expect(result.message).toBe('Account has been disabled');
    });
  });
  
  describe('JWT Generation', () => {
    it('should generate valid JWT for kitchen user', async () => {
      const user = { id: '123', email: 'kitchen@test.com', role: 'kitchen' };
      const token = await generateJWT(user);
      const decoded = await verifyJWT(token);
      
      expect(decoded.id).toBe(user.id);
      expect(decoded.role).toBe('kitchen');
    });
  });
});
```

### Integration Test Strategy

Integration tests verify:

1. **API Endpoints**: Full request/response cycles
2. **Database Operations**: CRUD operations with real MongoDB
3. **Real-Time Features**: Socket.IO event handling
4. **External API Mocking**: Gemini and Google Maps API interactions

**Example Integration Test**:

```javascript
// __tests__/integration/esg.integration.test.js
describe('ESG Dashboard Integration', () => {
  beforeAll(async () => {
    await connectTestDB();
    await seedTestData();
  });
  
  afterAll(async () => {
    await cleanupTestDB();
    await disconnectTestDB();
  });
  
  it('should generate ESG report with real data', async () => {
    const response = await request(app)
      .get('/api/esg/dashboard')
      .set('Authorization', `Bearer ${governmentUserToken}`)
      .query({ startDate: '2024-01-01', endDate: '2024-12-31' });
    
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.metrics.environmental).toBeDefined();
    expect(response.body.data.metrics.social).toBeDefined();
    expect(response.body.data.metrics.governance).toBeDefined();
  });
});
```

### Test Coverage Goals

- **Unit Tests**: 80% code coverage minimum
- **Property Tests**: All 25 correctness properties implemented
- **Integration Tests**: All API endpoints covered
- **E2E Tests**: Critical user flows (authentication, surplus listing, pickup tracking)

### Continuous Integration

Tests run automatically on:
- Every commit (unit tests only)
- Pull requests (unit + property tests)
- Pre-deployment (full test suite including integration tests)


## API Specifications

### New and Modified Endpoints

#### Authentication Endpoints

**POST /api/auth/login**
```javascript
Request:
{
  "firebaseToken": "string",
  "role": "kitchen" | "ngo" | "government" | "admin"
}

Response (Success):
{
  "success": true,
  "token": "jwt-token-string",
  "user": {
    "id": "string",
    "email": "string",
    "role": "string",
    "name": "string",
    "organization": "string"
  }
}

Response (Error):
{
  "success": false,
  "message": "User-friendly error message"
}
```

#### ESG Endpoints

**GET /api/esg/dashboard**
```javascript
Query Parameters:
- startDate: ISO date string (required)
- endDate: ISO date string (required)
- region: string (optional)
- institutionType: string (optional)
- kitchenIds: comma-separated string (optional)

Response:
{
  "success": true,
  "data": {
    "metrics": {
      "environmental": {
        "totalWasteReduced": number,
        "carbonEmissionsAvoided": number,
        "biogasEnergyGenerated": number,
        "waterSaved": number,
        "breakdown": [...]
      },
      "social": {
        "mealsRedistributed": number,
        "peopleServed": number,
        "ngoPartnerships": number,
        "communitiesReached": number,
        "breakdown": [...]
      },
      "governance": {
        "complianceRate": number,
        "auditCompletion": number,
        "dataQualityScore": number,
        "averageResponseTime": number,
        "issuesResolved": number
      }
    },
    "compliance": {
      "status": "compliant" | "warning" | "non_compliant",
      "gaps": [...],
      "trends": [...]
    }
  }
}
```

**GET /api/esg/compliance/recommendations**
```javascript
Query Parameters:
- region: string (optional)

Response:
{
  "success": true,
  "data": {
    "recommendations": [
      {
        "category": "environmental" | "social" | "governance",
        "priority": "high" | "medium" | "low",
        "suggestion": "string",
        "expectedImpact": "string"
      }
    ],
    "aiGenerated": boolean,
    "generatedAt": "ISO date string"
  }
}
```

**POST /api/esg/compliance/targets**
```javascript
Request:
{
  "region": "string",
  "targetRate": number,
  "period": "monthly" | "quarterly" | "annual"
}

Response:
{
  "success": true,
  "data": {
    "region": "string",
    "targetRate": number,
    "period": "string",
    "createdAt": "ISO date string"
  }
}
```

**GET /api/esg/export**
```javascript
Query Parameters:
- reportId: string (required)
- format: "pdf" | "csv" (required)

Response:
- Content-Type: application/pdf or text/csv
- Content-Disposition: attachment; filename="esg-report-{reportId}.{format}"
- Binary file data
```

#### Smart Analytics Endpoints

**GET /api/analytics/kitchen/insights**
```javascript
Headers:
- Authorization: Bearer {jwt-token}

Query Parameters:
- startDate: ISO date string (optional, defaults to 90 days ago)
- endDate: ISO date string (optional, defaults to today)

Response:
{
  "success": true,
  "data": {
    "wasteReductionRecommendations": [string],
    "predictedWastePatterns": [
      {
        "period": "string",
        "predictedWaste": number,
        "confidence": number
      }
    ],
    "optimalMealQuantities": {
      "breakfast": number,
      "lunch": number,
      "dinner": number
    },
    "peakWastePeriods": [
      {
        "period": "string",
        "wasteAmount": number,
        "mitigationStrategies": [string]
      }
    ]
  },
  "cached": boolean,
  "generatedAt": "ISO date string"
}
```

#### Tracking Endpoints

**POST /api/tracking/start**
```javascript
Request:
{
  "pickupId": "string",
  "kitchenLocation": {
    "lat": number,
    "lng": number
  },
  "ngoLocation": {
    "lat": number,
    "lng": number
  }
}

Response:
{
  "success": true,
  "data": {
    "trackingId": "string",
    "route": [[lng, lat], ...],
    "estimatedArrival": "ISO date string",
    "distance": number
  }
}
```

**PUT /api/tracking/:trackingId/location**
```javascript
Request:
{
  "currentLocation": {
    "lat": number,
    "lng": number
  },
  "speed": number,
  "accuracy": number
}

Response:
{
  "success": true,
  "data": {
    "estimatedArrival": "ISO date string",
    "distanceRemaining": number
  }
}
```

**POST /api/tracking/:trackingId/complete**
```javascript
Response:
{
  "success": true,
  "data": {
    "trackingId": "string",
    "completedAt": "ISO date string",
    "totalDistance": number,
    "totalDuration": number
  }
}
```

**GET /api/tracking/history/:pickupId**
```javascript
Response:
{
  "success": true,
  "data": {
    "pickupId": "string",
    "sessions": [
      {
        "trackingId": "string",
        "startedAt": "ISO date string",
        "completedAt": "ISO date string",
        "route": [[lng, lat], ...],
        "locationHistory": [...]
      }
    ]
  }
}
```

#### Notification Endpoints

**GET /api/notifications**
```javascript
Headers:
- Authorization: Bearer {jwt-token}

Query Parameters:
- page: number (default: 1)
- limit: number (default: 20)
- unreadOnly: boolean (default: false)

Response:
{
  "success": true,
  "data": {
    "notifications": [
      {
        "id": "string",
        "type": "string",
        "title": "string",
        "message": "string",
        "data": {},
        "read": boolean,
        "priority": "string",
        "createdAt": "ISO date string"
      }
    ],
    "pagination": {
      "page": number,
      "limit": number,
      "total": number,
      "pages": number
    },
    "unreadCount": number
  }
}
```

**PUT /api/notifications/:id/read**
```javascript
Response:
{
  "success": true,
  "data": {
    "id": "string",
    "read": true
  }
}
```

**PUT /api/notifications/read-all**
```javascript
Response:
{
  "success": true,
  "data": {
    "updatedCount": number
  }
}
```

#### Seed Data Endpoint

**POST /api/seed/esg-demo**
```javascript
Request:
{
  "days": number (default: 90),
  "kitchenCount": number (default: 5)
}

Response:
{
  "success": true,
  "data": {
    "foodLogsCreated": number,
    "dateRange": {
      "start": "ISO date string",
      "end": "ISO date string"
    }
  }
}
```

**DELETE /api/seed/clear-demo**
```javascript
Response:
{
  "success": true,
  "data": {
    "deletedCount": number
  }
}
```


### Socket.IO Events

#### Client → Server Events

**join-user**
```javascript
socket.emit('join-user', userId);
// Joins user to their personal notification room
```

**join-pickup**
```javascript
socket.emit('join-pickup', pickupId);
// Joins user to a specific pickup tracking room
```

**leave-pickup**
```javascript
socket.emit('leave-pickup', pickupId);
// Leaves a specific pickup tracking room
```

**update-location**
```javascript
socket.emit('update-location', {
  trackingId: 'string',
  location: { lat: number, lng: number },
  speed: number,
  accuracy: number
});
// Updates current location during active tracking
```

#### Server → Client Events

**new-notification**
```javascript
socket.on('new-notification', (notification) => {
  // notification: { id, type, title, message, data, priority, createdAt }
});
// Sent when a new notification is created for the user
```

**pickup-status-update**
```javascript
socket.on('pickup-status-update', (data) => {
  // data: { pickupId, status, updatedAt, updatedBy }
});
// Sent when pickup status changes
```

**location-update**
```javascript
socket.on('location-update', (data) => {
  // data: { trackingId, currentLocation, estimatedArrival, distanceRemaining }
});
// Sent when NGO location is updated during tracking
```

**tracking-started**
```javascript
socket.on('tracking-started', (data) => {
  // data: { trackingId, pickupId, route, estimatedArrival }
});
// Sent when tracking session begins
```

**tracking-completed**
```javascript
socket.on('tracking-completed', (data) => {
  // data: { trackingId, pickupId, completedAt, totalDistance, totalDuration }
});
// Sent when tracking session ends
```

**compliance-alert**
```javascript
socket.on('compliance-alert', (data) => {
  // data: { region, complianceRate, threshold, gaps }
});
// Sent when compliance rate falls below threshold
```


## Implementation Plan

### Phase 1: Foundation (Week 1)

**Priority: Critical**

1. **Environment Validation** (Req 14)
   - Implement `backend/utils/envValidator.js`
   - Add validation to server startup
   - Update `.env.example` with all required variables
   - Test with missing/invalid variables

2. **Logging Infrastructure** (Req 15)
   - Install winston logging library
   - Implement `backend/services/loggerService.js`
   - Add request logging middleware
   - Configure log rotation
   - Test Docker stdout logging

3. **Documentation Cleanup** (Req 1, 2)
   - Remove duplicate markdown files with "2" suffix
   - Create comprehensive Docker documentation
   - Update README with new features
   - Document environment variables

### Phase 2: Authentication Fixes (Week 1-2)

**Priority: Critical**

4. **Authentication Service Enhancement** (Req 3, 4, 10)
   - Fix Firebase token verification
   - Implement proper JWT generation with roles
   - Add error mapping for user-friendly messages
   - Implement session persistence
   - Add comprehensive error logging
   - Test all authentication flows

5. **Dashboard Routing** (Req 3, 4)
   - Fix Kitchen Dashboard login redirect
   - Fix NGO Dashboard login redirect
   - Implement role-based route guards
   - Test session persistence across refreshes

### Phase 3: External API Integration (Week 2-3)

**Priority: High**

6. **Gemini AI Service** (Req 6)
   - Install Google Generative AI SDK
   - Implement `backend/services/geminiService.js`
   - Add API key configuration
   - Implement response caching
   - Add error handling with fallbacks
   - Test with sample data

7. **Google Maps Service** (Req 8)
   - Install Google Maps API client
   - Implement `backend/services/mapsService.js`
   - Add route calculation
   - Add ETA calculation
   - Implement fallback to Leaflet
   - Test with various locations

8. **Rate Limiting** (Req 12)
   - Implement `backend/middleware/rateLimiter.js`
   - Add rate limits for Gemini API (100/hour)
   - Add rate limits for Google Maps (500/day)
   - Implement 429 error responses
   - Add rate limit logging
   - Test limit enforcement

9. **Response Caching** (Req 6, 12)
   - Install node-cache
   - Implement `backend/services/cacheService.js`
   - Add cache for Gemini responses (1 hour)
   - Add cache for Maps responses (5 minutes)
   - Test cache hit/miss scenarios

### Phase 4: ESG Enhancements (Week 3-4)

**Priority: High**

10. **ESG Dashboard Fix** (Req 5)
    - Debug ESG data generation issues
    - Fix MongoDB queries
    - Implement proper metric calculations
    - Add empty state handling
    - Test with real and empty data

11. **ESG Compliance Features** (Req 7)
    - Extend ESG Report model with compliance fields
    - Implement compliance gap detection
    - Add compliance trend tracking
    - Implement threshold alerts
    - Add custom target setting
    - Implement PDF/CSV export
    - Integrate Gemini for recommendations
    - Test all compliance features

12. **Smart Analytics Dashboard** (Req 9)
    - Implement kitchen analytics aggregation
    - Add Gemini integration for insights
    - Implement waste pattern prediction
    - Add optimal quantity suggestions
    - Identify peak waste periods
    - Add daily refresh scheduling
    - Test with various data patterns

### Phase 5: Real-Time Tracking (Week 4-5)

**Priority: High**

13. **Tracking Service** (Req 8)
    - Create TrackingSession model
    - Implement `backend/services/trackingService.js`
    - Add tracking start/update/complete endpoints
    - Integrate Google Maps for routes
    - Calculate and update ETA
    - Store location history
    - Test tracking lifecycle

14. **Real-Time Updates** (Req 8, 13)
    - Enhance Socket.IO event handlers
    - Implement location broadcasting
    - Add pickup status broadcasting
    - Test real-time updates with multiple clients

15. **Frontend Map Integration** (Req 8)
    - Add Google Maps React component
    - Implement route visualization
    - Add real-time location markers
    - Show ETA on map
    - Implement fallback to Leaflet
    - Test map interactions

### Phase 6: Notifications (Week 5)

**Priority: Medium**

16. **Notification Service Enhancement** (Req 13)
    - Extend Notification model
    - Implement nearby NGO detection
    - Add notification persistence
    - Implement read/unread tracking
    - Add notification history
    - Test notification delivery

17. **Real-Time Notifications** (Req 13)
    - Implement Socket.IO notification events
    - Add notification broadcasting
    - Update frontend notification UI
    - Add unread count badge
    - Test real-time delivery

### Phase 7: Demo Data & Testing (Week 6)

**Priority: Medium**

18. **ESG Demo Data Seeding** (Req 11)
    - Create seed script for Food_Log records
    - Generate 90 days of historical data
    - Create varied meal types
    - Generate realistic waste percentages
    - Associate with existing kitchens
    - Add clear demo data command
    - Test ESG calculations with seeded data

19. **Property-Based Tests**
    - Install fast-check library
    - Implement all 25 correctness properties
    - Configure 100 iterations per test
    - Add property test tags
    - Run full property test suite

20. **Unit & Integration Tests**
    - Write unit tests for all services
    - Write integration tests for API endpoints
    - Test error handling scenarios
    - Test edge cases
    - Achieve 80% code coverage

### Phase 8: Deployment & Documentation (Week 6-7)

**Priority: Medium**

21. **Docker Configuration**
    - Update docker-compose.yml with new services
    - Add environment variables for APIs
    - Configure log aggregation
    - Test containerized deployment

22. **Documentation**
    - Complete Docker documentation
    - Document all new API endpoints
    - Create deployment guide
    - Write troubleshooting guide
    - Update QUICK_START guide

23. **Production Deployment**
    - Deploy to staging environment
    - Run full test suite
    - Performance testing
    - Security audit
    - Deploy to production

### Dependencies Between Phases

```mermaid
graph LR
    P1[Phase 1: Foundation] --> P2[Phase 2: Auth]
    P1 --> P3[Phase 3: APIs]
    P2 --> P4[Phase 4: ESG]
    P3 --> P4
    P3 --> P5[Phase 5: Tracking]
    P4 --> P7[Phase 7: Testing]
    P5 --> P6[Phase 6: Notifications]
    P6 --> P7
    P7 --> P8[Phase 8: Deployment]
```

### Risk Mitigation

**Risk**: External API rate limits exceeded in production
- **Mitigation**: Implement aggressive caching, monitor usage, add fallback mechanisms

**Risk**: Real-time tracking performance issues with many concurrent users
- **Mitigation**: Implement location update throttling, use Redis for Socket.IO scaling

**Risk**: ESG metric calculations slow with large datasets
- **Mitigation**: Add database indexes, implement pagination, cache results

**Risk**: Gemini API costs higher than expected
- **Mitigation**: Implement strict rate limiting, cache aggressively, monitor usage


## Security Considerations

### Authentication & Authorization

1. **JWT Security**
   - Use strong JWT_SECRET (minimum 32 characters)
   - Set appropriate token expiration (24 hours)
   - Implement token refresh mechanism
   - Validate token signature on every request
   - Include role in JWT payload for authorization

2. **Firebase Integration**
   - Store Firebase credentials securely in environment variables
   - Never expose Firebase private key in client code
   - Validate Firebase tokens on backend before issuing JWT
   - Implement rate limiting on authentication endpoints

3. **Role-Based Access Control**
   - Validate user role on every protected endpoint
   - Implement middleware for role checking
   - Deny access by default, allow explicitly
   - Log unauthorized access attempts

### API Security

1. **External API Keys**
   - Store all API keys in environment variables
   - Never commit API keys to version control
   - Rotate API keys periodically
   - Monitor API usage for anomalies
   - Implement rate limiting to prevent abuse

2. **Input Validation**
   - Validate all user inputs on backend
   - Sanitize inputs to prevent injection attacks
   - Use Mongoose schema validation
   - Implement request size limits
   - Validate file uploads (type, size)

3. **CORS Configuration**
   - Restrict CORS to known frontend origins
   - Don't use wildcard (*) in production
   - Include credentials only for trusted origins
   - Validate Origin header on requests

### Data Security

1. **Sensitive Data Handling**
   - Never log passwords or tokens
   - Hash passwords with bcrypt (12 rounds)
   - Filter sensitive fields from error responses
   - Implement data encryption at rest (MongoDB)
   - Use HTTPS for all communications

2. **Database Security**
   - Use MongoDB authentication
   - Implement connection string encryption
   - Limit database user permissions
   - Regular database backups
   - Implement audit logging for sensitive operations

### Real-Time Communication Security

1. **Socket.IO Security**
   - Authenticate Socket.IO connections with JWT
   - Validate user permissions before joining rooms
   - Implement rate limiting on socket events
   - Sanitize data before broadcasting
   - Log suspicious socket activity

2. **Location Data Privacy**
   - Only share location with authorized users
   - Implement location data retention policy
   - Allow users to disable location tracking
   - Anonymize historical location data

### Logging & Monitoring

1. **Security Logging**
   - Log all authentication attempts
   - Log authorization failures
   - Log rate limit violations
   - Log external API errors
   - Implement log aggregation and alerting

2. **Sensitive Data in Logs**
   - Never log passwords or tokens
   - Mask email addresses in logs
   - Redact API keys from error logs
   - Implement log access controls

### Compliance

1. **Data Privacy**
   - Implement GDPR-compliant data handling
   - Provide user data export functionality
   - Implement data deletion on request
   - Document data retention policies

2. **ESG Reporting**
   - Ensure data integrity with checksums
   - Implement audit trails for reports
   - Prevent report tampering
   - Secure report download URLs with expiration


## Performance Considerations

### Backend Optimization

1. **Database Optimization**
   - Add indexes for frequently queried fields
   - Implement pagination for large result sets
   - Use aggregation pipelines for complex queries
   - Cache frequently accessed data
   - Implement connection pooling

2. **API Response Optimization**
   - Implement response compression (gzip)
   - Use field projection to limit returned data
   - Implement ETags for conditional requests
   - Add response caching headers
   - Minimize payload size

3. **External API Optimization**
   - Cache API responses aggressively
   - Implement request batching where possible
   - Use connection pooling for HTTP clients
   - Implement circuit breakers for failing APIs
   - Monitor API response times

### Frontend Optimization

1. **React Performance**
   - Implement code splitting by route
   - Use React.memo for expensive components
   - Implement virtual scrolling for long lists
   - Lazy load images and maps
   - Optimize re-renders with useMemo/useCallback

2. **Map Performance**
   - Throttle location updates (max 1 per 30 seconds)
   - Limit number of markers on map
   - Use marker clustering for dense areas
   - Lazy load map components
   - Implement map viewport optimization

3. **Real-Time Performance**
   - Throttle Socket.IO events
   - Implement event batching
   - Use binary data for location updates
   - Limit number of active socket connections
   - Implement reconnection backoff

### Caching Strategy

1. **Application Cache**
   - Gemini API responses: 1 hour TTL
   - Google Maps routes: 5 minutes TTL
   - ESG metrics: 15 minutes TTL
   - User analytics: 30 minutes TTL
   - Static data: 24 hours TTL

2. **Browser Cache**
   - Static assets: 1 year cache
   - API responses: Use ETags
   - Map tiles: Browser default
   - User preferences: localStorage

### Scalability

1. **Horizontal Scaling**
   - Stateless API design for load balancing
   - Use Redis for shared session storage
   - Implement Socket.IO Redis adapter for multi-server
   - Use MongoDB replica sets
   - Implement CDN for static assets

2. **Vertical Scaling**
   - Monitor CPU and memory usage
   - Optimize database queries
   - Implement worker threads for heavy tasks
   - Use clustering for Node.js processes

### Monitoring & Metrics

1. **Performance Metrics**
   - API response times (p50, p95, p99)
   - Database query times
   - External API latency
   - Socket.IO connection count
   - Cache hit/miss ratios

2. **Resource Metrics**
   - CPU usage
   - Memory usage
   - Database connections
   - Network bandwidth
   - Disk I/O

3. **Business Metrics**
   - Active users
   - Surplus listings created
   - Pickups completed
   - ESG reports generated
   - API usage by service


## Deployment Configuration

### Environment Variables

**Required Variables**:
```bash
# Server Configuration
PORT=5001
NODE_ENV=production
FRONTEND_URL=https://smartserve-nmims.web.app

# Database
MONGODB_URI=mongodb://localhost:27017/smartserve

# Authentication
JWT_SECRET=your-secure-jwt-secret-min-32-chars
JWT_EXPIRES_IN=24h

# Firebase Configuration
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY=your-private-key
FIREBASE_CLIENT_EMAIL=your-client-email
```

**Optional Variables** (Features disabled if not set):
```bash
# External APIs
GEMINI_API_KEY=your-gemini-api-key
GOOGLE_MAPS_API_KEY=your-google-maps-api-key

# Rate Limiting
GEMINI_RATE_LIMIT=100
GEMINI_RATE_WINDOW=3600000
MAPS_RATE_LIMIT=500
MAPS_RATE_WINDOW=86400000

# Caching
CACHE_TTL_GEMINI=3600
CACHE_TTL_MAPS=300
CACHE_TTL_ESG=900

# Logging
LOG_LEVEL=info
LOG_DIR=./logs

# Docker
DOCKER_ENV=true
```

### Docker Compose Configuration

**Updated docker-compose.yml**:
```yaml
version: '3.8'

services:
  mongodb:
    image: mongo:7
    container_name: smartserve-mongo
    restart: unless-stopped
    ports:
      - "27017:27017"
    volumes:
      - mongo-data:/data/db
    environment:
      MONGO_INITDB_DATABASE: smartserve
    healthcheck:
      test: echo 'db.runCommand("ping").ok' | mongosh localhost:27017/smartserve --quiet
      interval: 10s
      timeout: 5s
      retries: 5

  backend:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: smartserve-api
    restart: unless-stopped
    ports:
      - "5001:5001"
    environment:
      PORT: 5001
      MONGODB_URI: mongodb://mongodb:27017/smartserve
      JWT_SECRET: ${JWT_SECRET}
      JWT_EXPIRES_IN: 24h
      NODE_ENV: production
      FRONTEND_URL: ${FRONTEND_URL}
      FIREBASE_PROJECT_ID: ${FIREBASE_PROJECT_ID}
      FIREBASE_PRIVATE_KEY: ${FIREBASE_PRIVATE_KEY}
      FIREBASE_CLIENT_EMAIL: ${FIREBASE_CLIENT_EMAIL}
      GEMINI_API_KEY: ${GEMINI_API_KEY}
      GOOGLE_MAPS_API_KEY: ${GOOGLE_MAPS_API_KEY}
      DOCKER_ENV: "true"
      LOG_LEVEL: info
    depends_on:
      mongodb:
        condition: service_healthy
    volumes:
      - ./backend/logs:/app/logs
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:5001/api/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  frontend:
    image: node:20-alpine
    container_name: smartserve-frontend
    working_dir: /app
    volumes:
      - ./frontend:/app
      - /app/node_modules
    ports:
      - "5173:5173"
    command: sh -c "npm install && npx vite --host 0.0.0.0"
    environment:
      VITE_API_URL: http://localhost:5001/api
      VITE_FIREBASE_API_KEY: ${VITE_FIREBASE_API_KEY}
      VITE_FIREBASE_AUTH_DOMAIN: ${VITE_FIREBASE_AUTH_DOMAIN}
      VITE_FIREBASE_PROJECT_ID: ${VITE_FIREBASE_PROJECT_ID}
      VITE_GOOGLE_MAPS_API_KEY: ${GOOGLE_MAPS_API_KEY}
    depends_on:
      - backend

volumes:
  mongo-data:
```

### Dockerfile Updates

**Backend Dockerfile**:
```dockerfile
FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY backend/package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application code
COPY backend/ ./

# Create logs directory
RUN mkdir -p logs

# Expose port
EXPOSE 5001

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:5001/api/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start application
CMD ["node", "server.js"]
```

### Deployment Steps

**Local Development**:
```bash
# 1. Clone repository
git clone <repository-url>
cd smartserve

# 2. Install dependencies
cd backend && npm install
cd ../frontend && npm install

# 3. Configure environment
cp .env.example .env
# Edit .env with your configuration

# 4. Start services
npm run dev
```

**Docker Deployment**:
```bash
# 1. Configure environment
cp .env.example .env
# Edit .env with production values

# 2. Build and start containers
docker-compose up -d

# 3. Check service health
docker-compose ps
docker-compose logs -f backend

# 4. Seed demo data (optional)
curl -X POST http://localhost:5001/api/seed/esg-demo \
  -H "Content-Type: application/json" \
  -d '{"days": 90, "kitchenCount": 5}'
```

**Production Deployment** (Render/Railway/AWS):
```bash
# 1. Set environment variables in platform dashboard
# 2. Connect GitHub repository
# 3. Configure build command: npm install
# 4. Configure start command: node server.js
# 5. Set health check endpoint: /api/health
# 6. Deploy
```

### Monitoring Setup

**Health Check Endpoint**:
```javascript
app.get('/api/health', async (req, res) => {
  try {
    // Check database connection
    await mongoose.connection.db.admin().ping();
    
    // Check external APIs (optional)
    const geminiStatus = process.env.GEMINI_API_KEY ? 'configured' : 'not_configured';
    const mapsStatus = process.env.GOOGLE_MAPS_API_KEY ? 'configured' : 'not_configured';
    
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database: 'connected',
      externalAPIs: {
        gemini: geminiStatus,
        googleMaps: mapsStatus
      }
    });
  } catch (error) {
    res.status(503).json({
      status: 'error',
      message: 'Service unavailable',
      error: error.message
    });
  }
});
```

### Backup Strategy

1. **Database Backups**
   - Daily automated backups
   - Retention: 30 days
   - Test restore monthly

2. **Log Backups**
   - Archive logs older than 7 days
   - Retention: 90 days
   - Compress archived logs

3. **Configuration Backups**
   - Version control for all configs
   - Document environment variables
   - Maintain deployment runbooks


## Appendix

### Technology Stack Summary

**Backend**:
- Runtime: Node.js 20.x
- Framework: Express 4.x
- Database: MongoDB 7.x with Mongoose ODM
- Authentication: Firebase Admin SDK + JWT
- Real-time: Socket.IO 4.x
- Logging: Winston
- Testing: Jest + fast-check
- Caching: node-cache

**Frontend**:
- Framework: React 19.x
- Build Tool: Vite 7.x
- Routing: React Router 7.x
- HTTP Client: Axios
- Maps: Google Maps React + Leaflet (fallback)
- Charts: Recharts
- Notifications: React Hot Toast
- Real-time: Socket.IO Client

**External Services**:
- Authentication: Firebase Auth
- AI Analytics: Google Gemini API
- Maps & Routing: Google Maps API
- Hosting: Firebase Hosting (frontend), Render/Railway (backend)

**DevOps**:
- Containerization: Docker + Docker Compose
- Version Control: Git
- CI/CD: GitHub Actions (recommended)
- Monitoring: Health check endpoints + logging

### Database Indexes

**Critical Indexes for Performance**:

```javascript
// User model
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ role: 1 });
userSchema.index({ location: '2dsphere' });

// SurplusListing model
surplusListingSchema.index({ kitchenId: 1, createdAt: -1 });
surplusListingSchema.index({ status: 1 });
surplusListingSchema.index({ matchedNgoId: 1 });

// Notification model
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, read: 1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// TrackingSession model
trackingSessionSchema.index({ pickupId: 1 });
trackingSessionSchema.index({ status: 1, startedAt: -1 });
trackingSessionSchema.index({ kitchenLocation: '2dsphere' });
trackingSessionSchema.index({ currentLocation: '2dsphere' });

// ESGReport model
esgReportSchema.index({ reportId: 1 }, { unique: true });
esgReportSchema.index({ generatedAt: -1 });
esgReportSchema.index({ 'filters.region': 1, period: 1 });
esgReportSchema.index({ 'compliance.status': 1 });

// AnalyticsCache model
analyticsCacheSchema.index({ cacheKey: 1 }, { unique: true });
analyticsCacheSchema.index({ userId: 1, dataType: 1 });
analyticsCacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// APIUsageLog model
apiUsageLogSchema.index({ userId: 1, timestamp: -1 });
apiUsageLogSchema.index({ apiService: 1, timestamp: -1 });
apiUsageLogSchema.index({ responseStatus: 1 });
```

### External API Rate Limits

**Google Gemini API**:
- Free tier: 60 requests per minute
- Application limit: 100 requests per hour per user
- Caching: 1 hour TTL to reduce calls
- Fallback: Display cached insights or generic recommendations

**Google Maps API**:
- Free tier: $200 credit per month (~28,000 map loads)
- Application limit: 500 requests per day
- Caching: 5 minutes TTL for routes
- Fallback: Leaflet with OpenStreetMap tiles

### Migration Guide

**From Existing System**:

1. **Database Migration**:
   - No schema changes to existing models
   - Add new models: TrackingSession, AnalyticsCache, APIUsageLog
   - Add new fields to Notification and ESGReport models
   - Run migration script to add indexes

2. **Environment Variables**:
   - Add new required variables: JWT_SECRET validation
   - Add optional variables: GEMINI_API_KEY, GOOGLE_MAPS_API_KEY
   - Update .env.example with all new variables

3. **Code Changes**:
   - Update authentication flow in frontend
   - Add new API endpoints
   - Integrate Socket.IO events
   - Add Google Maps components

4. **Testing**:
   - Run existing test suite to ensure no regressions
   - Add new property-based tests
   - Test all new features

5. **Deployment**:
   - Deploy to staging first
   - Run smoke tests
   - Monitor logs and metrics
   - Deploy to production with rollback plan

### Troubleshooting Guide

**Authentication Issues**:
- Check Firebase credentials in environment variables
- Verify JWT_SECRET is at least 32 characters
- Check token expiration settings
- Review authentication error logs

**ESG Dashboard Not Loading**:
- Verify MongoDB connection
- Check if Food_Log records exist
- Review ESG calculation logs
- Test with demo data seeding

**Real-Time Tracking Not Working**:
- Verify Socket.IO connection
- Check Google Maps API key
- Review location update logs
- Test with fallback Leaflet map

**External API Errors**:
- Check API key configuration
- Verify rate limits not exceeded
- Review API usage logs
- Test fallback mechanisms

**Performance Issues**:
- Check database indexes
- Review cache hit ratios
- Monitor API response times
- Check for N+1 query problems

### Future Enhancements

**Potential Future Features**:

1. **Advanced Analytics**:
   - Machine learning for waste prediction
   - Anomaly detection in waste patterns
   - Automated meal planning optimization

2. **Mobile Applications**:
   - Native iOS and Android apps
   - Push notifications
   - Offline mode support

3. **Enhanced Tracking**:
   - Driver mobile app
   - Photo verification at pickup
   - Temperature monitoring for food safety

4. **Expanded ESG Features**:
   - Blockchain for report verification
   - Third-party ESG audits
   - Carbon credit marketplace

5. **Integration Capabilities**:
   - ERP system integration
   - Accounting software integration
   - Government reporting APIs

---

## Document Revision History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2024-01-15 | AI Assistant | Initial design document |

---

## Approval

This design document requires approval before proceeding to implementation.

**Reviewers**:
- [ ] Technical Lead
- [ ] Product Owner
- [ ] Security Team
- [ ] DevOps Team

**Approved By**: _________________ Date: _________

