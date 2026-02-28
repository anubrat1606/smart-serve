# Design Document: AI Analytics & ESG Reporting

## Overview

This design document specifies the architecture and implementation approach for adding advanced AI-powered analytics and ESG (Environmental, Social, Governance) reporting capabilities to the SmartServe food waste management platform. The system will enhance existing waste tracking with predictive analytics, demand forecasting, granular carbon impact estimation, real-time anomaly detection, and comprehensive compliance reporting for government stakeholders.

### System Context

SmartServe is a food waste management platform connecting kitchens, NGOs, government agencies, and biogas facilities. The current system tracks food production, surplus redistribution, and waste disposal. This enhancement adds:

- **Predictive Analytics**: ML-based demand forecasting to reduce waste proactively
- **Real-time Monitoring**: Anomaly detection with instant alerts for unusual waste patterns
- **Carbon Accounting**: Food-type-specific CO₂e calculations using FAO/UNEP standards
- **ESG Reporting**: Automated compliance reports with environmental, social, and governance metrics
- **Benchmarking**: Performance comparison against industry standards
- **Cost-Benefit Analysis**: Economic impact quantification for stakeholder justification

### Key Design Goals

1. **Accuracy**: Achieve <20% MAPE for demand predictions; use scientifically-validated emission factors
2. **Performance**: Real-time anomaly alerts within 30s; dashboard loads within 2s; API responses within 1s
3. **Scalability**: Support thousands of kitchens with millions of food log entries
4. **Compliance**: Meet GDPR/CCPA requirements; maintain 7-year audit trails
5. **Extensibility**: Modular architecture supporting new analytics features and ML models
6. **Transparency**: Explainable AI with clear reasoning for predictions and recommendations


## Architecture

### High-Level System Architecture

```mermaid
graph TB
    subgraph "Frontend Layer"
        KD[Kitchen Dashboard]
        GD[Government Dashboard]
        ED[ESG Dashboard]
    end
    
    subgraph "API Layer"
        API[Express REST API]
        WS[Socket.io WebSocket]
    end
    
    subgraph "Service Layer"
        DP[Demand Predictor]
        AD[Anomaly Detector]
        CC[Carbon Calculator]
        ESG[ESG Reporter]
        BS[Benchmarking Service]
        CBA[Cost-Benefit Analyzer]
    end
    
    subgraph "ML Pipeline"
        TS[Time Series Model]
        PT[Pattern Detector]
        MT[Model Trainer]
    end
    
    subgraph "Data Layer"
        MONGO[(MongoDB)]
        RTDB[(Firebase RTDB)]
        CACHE[(Redis Cache)]
    end
    
    subgraph "External Services"
        EMAIL[Email Service]
        PDF[PDF Generator]
        ESGAPI[Third-party ESG API]
    end
    
    KD --> API
    GD --> API
    ED --> API
    KD --> WS
    
    API --> DP
    API --> AD
    API --> CC
    API --> ESG
    API --> BS
    API --> CBA
    
    DP --> TS
    DP --> PT
    AD --> PT
    
    TS --> MT
    PT --> MONGO
    
    DP --> MONGO
    AD --> MONGO
    CC --> MONGO
    ESG --> MONGO
    BS --> MONGO
    CBA --> MONGO
    
    AD --> WS
    AD --> RTDB
    
    ESG --> EMAIL
    ESG --> PDF
    API --> ESGAPI
    
    DP --> CACHE
    BS --> CACHE
```

### Component Responsibilities

**Frontend Components:**
- **Kitchen Dashboard**: Displays predictions, anomaly alerts, waste trends, benchmarking, and goal tracking
- **Government Dashboard**: Provides ESG metrics overview, compliance status, and regional analytics
- **ESG Dashboard**: Interactive data exploration with charts, filters, and export capabilities

**Backend Services:**
- **Demand Predictor** (`demandPredictor.js`): Generates production forecasts using time series models and pattern analysis
- **Anomaly Detector** (`anomalyDetector.js`): Monitors waste patterns and triggers real-time alerts for deviations
- **Carbon Calculator** (`carbonCalculator.js`): Computes CO₂e emissions using food-type-specific factors
- **ESG Reporter** (`esgReporter.js`): Aggregates metrics and generates compliance reports
- **Benchmarking Service** (`benchmarkingService.js`): Compares performance against industry standards
- **Cost-Benefit Analyzer** (`costBenefitAnalyzer.js`): Calculates economic impact of waste reduction

**ML Pipeline:**
- **Time Series Model**: ARIMA/Prophet-based forecasting for demand prediction
- **Pattern Detector**: Statistical analysis to identify recurring consumption patterns
- **Model Trainer**: Automated retraining pipeline with validation and deployment

**Data Stores:**
- **MongoDB**: Primary data store for all application data
- **Firebase RTDB**: Real-time anomaly alerts and live dashboard updates
- **Redis Cache**: Performance optimization for frequently accessed analytics


## Components and Interfaces

### Backend Services

#### Demand Predictor Service

**Purpose**: Generate production forecasts to minimize waste while meeting demand

**Key Methods**:
```javascript
class DemandPredictor {
  // Generate forecast for specific kitchen, date, meal period, and food type
  async predictDemand(kitchenId, date, mealPeriod, foodType)
  // Returns: { predictedQuantity, confidenceInterval: {lower, upper}, confidenceScore, contributingFactors }
  
  // Detect recurring patterns in historical data
  async detectPatterns(kitchenId, minDays = 30)
  // Returns: [{ pattern, dayOfWeek, mealPeriod, foodType, confidence }]
  
  // Retrain model with recent data
  async retrainModel(kitchenId, daysOfData = 90)
  // Returns: { modelVersion, accuracy, mape, trainingDate }
}
```

**Algorithm**: 
- Uses Facebook Prophet for time series forecasting with seasonality detection
- Incorporates day-of-week effects, meal period patterns, and special events
- Confidence intervals calculated using prediction uncertainty
- Pattern detection via statistical analysis (autocorrelation, frequency analysis)

**Dependencies**: MongoDB (FoodLog, DemandPattern), Redis (caching)

---

#### Anomaly Detector Service

**Purpose**: Identify unusual waste patterns and trigger real-time alerts

**Key Methods**:
```javascript
class AnomalyDetector {
  // Check if new food log represents an anomaly
  async detectAnomaly(foodLogId)
  // Returns: { isAnomaly, severity, expectedRange, actualValue, suggestedActions }
  
  // Update baseline statistics for a kitchen
  async updateBaseline(kitchenId, windowDays = 30)
  // Returns: { mean, stdDev, threshold, updatedAt }
  
  // Get anomaly history for analysis
  async getAnomalyHistory(kitchenId, startDate, endDate)
  // Returns: [{ date, wastePercentage, severity, resolved }]
}
```

**Algorithm**:
- Statistical anomaly detection using Z-score (threshold: 2 standard deviations)
- Rolling 30-day baseline calculation for adaptive thresholds
- Severity classification: Low (2-2.5σ), Medium (2.5-3σ), High (>3σ)
- Contextual analysis considering day-of-week and meal period norms

**Dependencies**: MongoDB (FoodLog, AuditLog), Firebase RTDB (alerts), Socket.io (notifications)

---

#### Enhanced Carbon Calculator Service

**Purpose**: Compute accurate CO₂e emissions using food-type-specific factors

**Key Methods**:
```javascript
class CarbonCalculator {
  // Calculate CO2e for food waste
  async calculateEmissions(foodType, wasteKg)
  // Returns: { co2eKg, emissionFactor, source, calculatedAt }
  
  // Get emission factor for food type
  async getEmissionFactor(foodType)
  // Returns: { factor, unit, source, lastUpdated } or default 2.53
  
  // Aggregate emissions by dimensions
  async aggregateEmissions(filters: { kitchenId?, region?, startDate, endDate })
  // Returns: { totalCo2e, breakdown: [{ category, co2e }], period }
  
  // Update emission factors (admin only)
  async updateEmissionFactor(foodType, factor, source)
  // Returns: { success, previousFactor, newFactor, effectiveDate }
}
```

**Data Source**: 
- FAO Food Wastage Footprint database
- UNEP Food Waste Index Report 2021
- Minimum 20 food categories with specific factors
- Default factor: 2.53 kg CO₂e per kg (global average)

**Dependencies**: MongoDB (EmissionFactor, FoodLog)

---

#### ESG Reporter Service

**Purpose**: Generate comprehensive ESG compliance reports

**Key Methods**:
```javascript
class ESGReporter {
  // Generate compliance report for period
  async generateReport(period: 'monthly' | 'quarterly' | 'annual', endDate, filters?)
  // Returns: { reportId, metrics, generatedAt, checksum }
  
  // Get ESG dashboard metrics
  async getDashboardMetrics(filters: { region?, institutionType?, startDate, endDate })
  // Returns: { environmental, social, governance, trends }
  
  // Export report in specified format
  async exportReport(reportId, format: 'pdf' | 'csv' | 'json', language?)
  // Returns: { downloadUrl, expiresAt }
  
  // Calculate data quality score
  async calculateDataQuality(kitchenId?, startDate, endDate)
  // Returns: { score, completeness, timeliness, consistency, issues }
}
```

**Report Structure**:
- **Environmental**: Waste reduced, CO₂e avoided, biogas energy, water saved
- **Social**: Meals redistributed, people served, NGO partnerships, communities reached
- **Governance**: Compliance rate, audit completion, data quality, response time

**Dependencies**: MongoDB (all models), PDF Generator, Email Service

---

#### Benchmarking Service

**Purpose**: Compare kitchen performance against industry standards

**Key Methods**:
```javascript
class BenchmarkingService {
  // Get performance comparison for kitchen
  async getBenchmark(kitchenId, institutionType, period)
  // Returns: { kitchenScore, industryAverage, percentile, category, peerData }
  
  // Update benchmark reference data
  async updateBenchmarks(institutionType, referenceData)
  // Returns: { success, recordsUpdated, effectiveDate }
  
  // Get anonymized peer comparison
  async getPeerComparison(kitchenId, institutionType, metric)
  // Returns: [{ percentile, value, anonymizedId }]
}
```

**Performance Categories**:
- Excellent: Top 25% (percentile ≥ 75)
- Good: 25-50% (percentile 50-74)
- Average: 50-75% (percentile 25-49)
- Needs Improvement: Bottom 25% (percentile < 25)

**Dependencies**: MongoDB (FoodLog, BenchmarkData), Redis (caching)

---

#### Cost-Benefit Analyzer Service

**Purpose**: Quantify economic impact of waste reduction

**Key Methods**:
```javascript
class CostBenefitAnalyzer {
  // Calculate economic benefits
  async analyzeImpact(kitchenId, startDate, endDate)
  // Returns: { costSavings, biogasRevenue, carbonCredits, totalBenefit, projections }
  
  // Get configurable cost parameters
  async getCostParameters(institutionType)
  // Returns: { costPerKg, energyRate, carbonCreditRate, currency }
  
  // Update cost parameters (admin only)
  async updateCostParameters(institutionType, parameters)
  // Returns: { success, previousValues, newValues }
}
```

**Calculation Components**:
- **Cost Savings**: (waste_reduced_kg × cost_per_kg)
- **Biogas Revenue**: (unsafe_food_kg × biogas_yield × energy_rate)
- **Carbon Credits**: (co2e_avoided × carbon_credit_rate)
- **Total Benefit**: Sum of all components

**Dependencies**: MongoDB (FoodLog, CostParameters)


### API Endpoints

#### Analytics Endpoints

```
POST   /api/analytics/predictions
Body: { kitchenId, date, mealPeriod, foodType }
Response: { predictedQuantity, confidenceInterval, confidenceScore, contributingFactors }
Auth: Kitchen Manager

GET    /api/analytics/patterns/:kitchenId
Query: ?minDays=30
Response: [{ pattern, dayOfWeek, mealPeriod, foodType, confidence }]
Auth: Kitchen Manager

GET    /api/analytics/anomalies/:kitchenId
Query: ?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
Response: [{ date, wastePercentage, severity, resolved, suggestedActions }]
Auth: Kitchen Manager

POST   /api/analytics/model/retrain/:kitchenId
Body: { daysOfData: 90 }
Response: { modelVersion, accuracy, mape, trainingDate }
Auth: Admin
```

#### ESG Endpoints

```
GET    /api/esg/dashboard
Query: ?region=&institutionType=&startDate=&endDate=
Response: { environmental, social, governance, trends }
Auth: Government User

POST   /api/esg/reports/generate
Body: { period: 'monthly'|'quarterly'|'annual', endDate, filters, language }
Response: { reportId, status, estimatedCompletion }
Auth: Government User

GET    /api/esg/reports/:reportId
Response: { reportId, metrics, generatedAt, checksum, downloadUrl }
Auth: Government User

GET    /api/esg/reports/:reportId/export
Query: ?format=pdf|csv|json&language=en|es|fr
Response: File download
Auth: Government User

GET    /api/esg/data-quality
Query: ?kitchenId=&startDate=&endDate=
Response: { score, completeness, timeliness, consistency, issues }
Auth: Government User, Admin
```

#### Benchmarking Endpoints

```
GET    /api/benchmarking/:kitchenId
Query: ?period=monthly|quarterly|annual
Response: { kitchenScore, industryAverage, percentile, category, peerData }
Auth: Kitchen Manager

GET    /api/benchmarking/peer-comparison/:kitchenId
Query: ?metric=wastePercentage|carbonImpact
Response: [{ percentile, value, anonymizedId }]
Auth: Kitchen Manager
```

#### Cost-Benefit Endpoints

```
GET    /api/cost-benefit/:kitchenId
Query: ?startDate=&endDate=
Response: { costSavings, biogasRevenue, carbonCredits, totalBenefit, projections }
Auth: Kitchen Manager

GET    /api/cost-benefit/parameters/:institutionType
Response: { costPerKg, energyRate, carbonCreditRate, currency }
Auth: Kitchen Manager

PUT    /api/cost-benefit/parameters/:institutionType
Body: { costPerKg, energyRate, carbonCreditRate }
Response: { success, previousValues, newValues }
Auth: Admin
```

#### Goal Tracking Endpoints

```
POST   /api/goals
Body: { kitchenId, targetPercentage, period: 'monthly'|'quarterly', startDate }
Response: { goalId, target, progress: 0, status: 'active' }
Auth: Kitchen Manager

GET    /api/goals/:kitchenId
Response: [{ goalId, target, progress, status, achievements }]
Auth: Kitchen Manager

GET    /api/goals/:goalId/progress
Response: { goalId, currentProgress, daysRemaining, onTrack, projectedCompletion }
Auth: Kitchen Manager
```

#### Third-Party ESG API

```
GET    /api/external/esg/metrics
Headers: Authorization: Bearer <oauth_token>
Query: ?startDate=&endDate=&metrics=environmental,social,governance
Response: { data: {...}, timestamp, version }
Rate Limit: 1000 requests/hour per client
Auth: OAuth 2.0
```


### Frontend Components

#### Kitchen Dashboard Enhancements

**Predictive Analytics Widget**
```jsx
<PredictiveAnalytics 
  kitchenId={kitchenId}
  onPredictionRequest={(date, mealPeriod, foodType) => {...}}
/>
```
- Displays production recommendations with confidence intervals
- Shows contributing factors (historical patterns, seasonality, events)
- Low-confidence warnings when score < 0.6
- Interactive date/meal/food type selectors

**Anomaly Alert Component**
```jsx
<AnomalyAlert 
  alert={alertData}
  onAcknowledge={() => {...}}
  onResolve={() => {...}}
/>
```
- Real-time alerts via Socket.io
- Displays waste amount, expected range, severity
- Suggested corrective actions
- Acknowledgment and resolution tracking

**Waste Trends Chart**
```jsx
<WasteTrendsChart 
  kitchenId={kitchenId}
  period="monthly"
  metrics={['wastePercentage', 'carbonImpact']}
/>
```
- Time series visualization using Recharts
- Daily, weekly, monthly aggregations
- Flagged entries highlighted
- Drill-down to specific dates

**Benchmarking Comparison**
```jsx
<BenchmarkingCard 
  kitchenId={kitchenId}
  institutionType="university"
/>
```
- Performance category badge (Excellent/Good/Average/Needs Improvement)
- Percentile ranking visualization
- Anonymized peer comparison chart
- Improvement suggestions

**Goal Tracking Progress**
```jsx
<GoalTracker 
  goals={activeGoals}
  onSetGoal={(target, period) => {...}}
/>
```
- Progress bars with percentage completion
- Days remaining countdown
- Achievement badges (when gamification enabled)
- Historical achievement rates

**Cost-Benefit Dashboard**
```jsx
<CostBenefitAnalysis 
  kitchenId={kitchenId}
  period="monthly"
/>
```
- Cost savings breakdown
- Biogas revenue estimation
- Carbon credit potential
- Monthly and annual projections
- ROI visualization

---

#### Government Dashboard Components

**ESG Metrics Overview**
```jsx
<ESGOverview 
  filters={{ region, institutionType, dateRange }}
  onFilterChange={(filters) => {...}}
/>
```
- Environmental metrics cards (waste reduced, CO₂e avoided, biogas energy)
- Social impact metrics (meals redistributed, people served, NGO partnerships)
- Governance metrics (compliance rate, audit completion, data quality)
- Month-over-month trend indicators

**Regional Analytics Map**
```jsx
<RegionalMap 
  metric="wasteReduction"
  regions={regionData}
  onRegionClick={(region) => {...}}
/>
```
- Geographic visualization of performance
- Color-coded by metric value
- Interactive region selection
- Drill-down to institution level

**Compliance Status Table**
```jsx
<ComplianceTable 
  institutions={institutionList}
  sortBy="complianceRate"
  onExport={(format) => {...}}
/>
```
- Sortable/filterable institution list
- Compliance rate indicators
- Data quality scores
- Quick actions (view details, download report)

---

#### ESG Dashboard (Government)

**Interactive Time Series Charts**
```jsx
<InteractiveChart 
  data={timeSeriesData}
  metrics={['wasteVolume', 'carbonImpact', 'mealsRedistributed']}
  onZoom={(range) => {...}}
  onDrillDown={(dataPoint) => {...}}
/>
```
- Recharts with zoom/pan capabilities
- Multi-metric overlay
- Detailed tooltips on hover
- Comparison mode (multiple institutions/periods)

**Data Explorer**
```jsx
<DataExplorer 
  dimensions={['region', 'institutionType', 'timeperiod']}
  metrics={availableMetrics}
  onQuery={(query) => {...}}
/>
```
- Dynamic filter builder
- Custom metric selection
- Export to CSV/PDF
- Save custom views

**Report Generator**
```jsx
<ReportGenerator 
  onGenerate={(config) => {...}}
  templates={reportTemplates}
/>
```
- Period selection (monthly/quarterly/annual)
- Filter configuration
- Language selection (EN/ES/FR)
- Template customization
- Scheduled report setup


## Data Models

### New MongoDB Collections

#### DemandPattern Collection

```javascript
{
  _id: ObjectId,
  kitchenId: ObjectId,  // Reference to Kitchen
  pattern: String,      // e.g., "high_monday_lunch", "low_weekend_dinner"
  dayOfWeek: Number,    // 0-6 (Sunday-Saturday)
  mealPeriod: String,   // "breakfast", "lunch", "dinner"
  foodType: String,     // e.g., "rice", "vegetables", "meat"
  averageQuantity: Number,  // kg
  confidence: Number,   // 0-1
  occurrences: Number,  // How many times pattern observed
  lastDetected: Date,
  metadata: {
    seasonality: String,  // "none", "weekly", "monthly", "yearly"
    trend: String,        // "increasing", "stable", "decreasing"
    variance: Number
  },
  createdAt: Date,
  updatedAt: Date
}

// Indexes
db.demandpatterns.createIndex({ kitchenId: 1, dayOfWeek: 1, mealPeriod: 1 })
db.demandpatterns.createIndex({ confidence: -1 })
db.demandpatterns.createIndex({ lastDetected: -1 })
```

---

#### WasteGoal Collection

```javascript
{
  _id: ObjectId,
  kitchenId: ObjectId,
  targetPercentage: Number,  // Target waste reduction percentage
  period: String,            // "monthly", "quarterly"
  startDate: Date,
  endDate: Date,
  currentProgress: Number,   // 0-100
  status: String,            // "active", "achieved", "failed", "expired"
  baselineWaste: Number,     // kg, calculated at goal start
  currentWaste: Number,      // kg, updated daily
  achievements: [{
    date: Date,
    milestone: String,       // "25%", "50%", "75%", "100%"
    badge: String            // Badge identifier if gamification enabled
  }],
  createdBy: ObjectId,       // User who set the goal
  createdAt: Date,
  updatedAt: Date
}

// Indexes
db.wastegoals.createIndex({ kitchenId: 1, status: 1 })
db.wastegoals.createIndex({ endDate: 1 })
db.wastegoals.createIndex({ status: 1, endDate: -1 })
```

---

#### ESGReport Collection

```javascript
{
  _id: ObjectId,
  reportId: String,          // Unique identifier (UUID)
  period: String,            // "monthly", "quarterly", "annual"
  startDate: Date,
  endDate: Date,
  generatedAt: Date,
  generatedBy: ObjectId,     // Government user
  language: String,          // "en", "es", "fr"
  filters: {
    region: String,
    institutionType: String,
    kitchenIds: [ObjectId]
  },
  metrics: {
    environmental: {
      totalWasteReduced: Number,      // kg
      carbonEmissionsAvoided: Number, // kg CO2e
      biogasEnergyGenerated: Number,  // kWh
      waterSaved: Number,             // liters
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
        ngoId: ObjectId,
        mealsProvided: Number,
        region: String
      }]
    },
    governance: {
      complianceRate: Number,         // percentage
      auditCompletion: Number,        // percentage
      dataQualityScore: Number,       // 0-100
      averageResponseTime: Number,    // hours
      issuesResolved: Number
    }
  },
  checksum: String,          // SHA-256 hash for tamper detection
  downloadUrl: String,       // S3/storage URL
  expiresAt: Date,           // URL expiration
  status: String,            // "generating", "completed", "failed"
  createdAt: Date
}

// Indexes
db.esgreports.createIndex({ reportId: 1 }, { unique: true })
db.esgreports.createIndex({ generatedAt: -1 })
db.esgreports.createIndex({ 'filters.region': 1, period: 1 })
db.esgreports.createIndex({ status: 1 })
```

---

#### AuditLog Collection

```javascript
{
  _id: ObjectId,
  entityType: String,        // "FoodLog", "User", "ESGReport", etc.
  entityId: ObjectId,
  action: String,            // "create", "update", "delete", "export"
  userId: ObjectId,
  userRole: String,
  changes: {
    before: Object,          // Previous state (for updates)
    after: Object            // New state
  },
  metadata: {
    ipAddress: String,
    userAgent: String,
    apiEndpoint: String,
    requestId: String
  },
  timestamp: Date,
  immutable: Boolean         // Always true, enforced at DB level
}

// Indexes
db.auditlogs.createIndex({ entityType: 1, entityId: 1, timestamp: -1 })
db.auditlogs.createIndex({ userId: 1, timestamp: -1 })
db.auditlogs.createIndex({ timestamp: -1 })
db.auditlogs.createIndex({ action: 1, timestamp: -1 })

// Immutability enforcement
db.runCommand({
  collMod: "auditlogs",
  validator: { $jsonSchema: { properties: { immutable: { const: true } } } }
})
```

---

#### EmissionFactor Collection

```javascript
{
  _id: ObjectId,
  foodType: String,          // Standardized food category
  factor: Number,            // kg CO2e per kg of food waste
  unit: String,              // "kg_co2e_per_kg"
  source: String,            // "FAO 2021", "UNEP 2021", etc.
  region: String,            // "global", "north_america", etc.
  methodology: String,       // Brief description of calculation method
  confidence: String,        // "high", "medium", "low"
  validFrom: Date,
  validUntil: Date,          // null for current factors
  isDefault: Boolean,        // true for the 2.53 default factor
  metadata: {
    studyUrl: String,
    lastReviewed: Date,
    reviewedBy: ObjectId
  },
  createdAt: Date,
  updatedAt: Date
}

// Indexes
db.emissionfactors.createIndex({ foodType: 1, validFrom: -1 })
db.emissionfactors.createIndex({ isDefault: 1 })
db.emissionfactors.createIndex({ region: 1, foodType: 1 })
```

---

#### BenchmarkData Collection

```javascript
{
  _id: ObjectId,
  institutionType: String,   // "university", "hospital", "corporate", etc.
  metric: String,            // "wastePercentage", "carbonIntensity", etc.
  period: String,            // "monthly", "quarterly", "annual"
  statistics: {
    mean: Number,
    median: Number,
    stdDev: Number,
    percentiles: {
      p25: Number,
      p50: Number,
      p75: Number,
      p90: Number
    },
    sampleSize: Number
  },
  region: String,            // "global", "north_america", etc.
  dataSource: String,        // "industry_report_2024", "internal_aggregate"
  validFrom: Date,
  validUntil: Date,
  createdAt: Date,
  updatedAt: Date
}

// Indexes
db.benchmarkdata.createIndex({ institutionType: 1, metric: 1, validFrom: -1 })
db.benchmarkdata.createIndex({ period: 1, region: 1 })
```

---

#### CostParameters Collection

```javascript
{
  _id: ObjectId,
  institutionType: String,
  region: String,
  parameters: {
    costPerKg: Number,           // Currency per kg of food waste
    energyRate: Number,          // Currency per kWh
    carbonCreditRate: Number,    // Currency per ton CO2e
    biogasYield: Number,         // kWh per kg of organic waste
    currency: String             // "USD", "EUR", etc.
  },
  validFrom: Date,
  validUntil: Date,
  updatedBy: ObjectId,
  createdAt: Date,
  updatedAt: Date
}

// Indexes
db.costparameters.createIndex({ institutionType: 1, region: 1, validFrom: -1 })
```


### Enhanced Existing Collections

#### FoodLog Enhancements

```javascript
// Add new fields to existing FoodLog model
{
  // ... existing fields ...
  wastePercentage: Number,       // Calculated: (leftover / produced) × 100
  carbonImpact: Number,          // kg CO2e
  emissionFactor: Number,        // Factor used for calculation
  flaggedForReview: Boolean,     // true if wastePercentage > 30%
  anomalyDetected: Boolean,      // true if flagged by anomaly detector
  anomalySeverity: String,       // "low", "medium", "high"
  mealPeriod: String,            // "breakfast", "lunch", "dinner"
  specialEvent: String,          // Optional: "holiday", "conference", etc.
  predictedQuantity: Number,     // If prediction was used
  predictionAccuracy: Number,    // Actual vs predicted difference
  // ... existing fields ...
}

// New indexes for analytics queries
db.foodlogs.createIndex({ kitchenId: 1, createdAt: -1 })
db.foodlogs.createIndex({ kitchenId: 1, mealPeriod: 1, createdAt: -1 })
db.foodlogs.createIndex({ wastePercentage: -1, createdAt: -1 })
db.foodlogs.createIndex({ anomalyDetected: 1, createdAt: -1 })
db.foodlogs.createIndex({ flaggedForReview: 1, createdAt: -1 })
db.foodlogs.createIndex({ foodType: 1, createdAt: -1 })
```

#### User Model Enhancements

```javascript
// Add new fields for preferences and settings
{
  // ... existing fields ...
  preferences: {
    language: String,              // "en", "es", "fr"
    notifications: {
      anomalyAlerts: Boolean,
      goalAchievements: Boolean,
      weeklyReports: Boolean,
      maintenanceAlerts: Boolean
    },
    dashboard: {
      defaultPeriod: String,       // "daily", "weekly", "monthly"
      favoriteMetrics: [String]
    }
  },
  gamification: {
    enabled: Boolean,
    badges: [{
      badgeId: String,
      earnedAt: Date,
      category: String             // "waste_reduction", "consistency", etc.
    }],
    points: Number,
    level: Number
  }
  // ... existing fields ...
}
```

#### BiogasPlant Model Enhancements

```javascript
// Add new fields for predictive maintenance
{
  // ... existing fields ...
  operationalMetrics: {
    throughput: Number,            // kg per day
    efficiency: Number,            // percentage
    energyOutput: Number,          // kWh per day
    downtime: Number,              // hours per month
    lastMaintenance: Date,
    nextScheduledMaintenance: Date
  },
  maintenanceHistory: [{
    date: Date,
    type: String,                  // "preventive", "corrective", "emergency"
    duration: Number,              // hours
    cost: Number,
    notes: String
  }],
  alerts: [{
    alertId: String,
    type: String,                  // "efficiency_decline", "throughput_low"
    severity: String,
    triggeredAt: Date,
    resolvedAt: Date,
    resolution: String
  }]
  // ... existing fields ...
}

// New indexes
db.biogasplants.createIndex({ 'operationalMetrics.efficiency': 1 })
db.biogasplants.createIndex({ 'alerts.triggeredAt': -1 })
```


## Machine Learning Components

### Demand Prediction Model

**Algorithm**: Facebook Prophet (Time Series Forecasting)

**Why Prophet**:
- Handles seasonality (daily, weekly, yearly) automatically
- Robust to missing data and outliers
- Provides uncertainty intervals
- Easy to incorporate special events/holidays
- Performs well with limited historical data (30+ days)

**Model Architecture**:
```
Input Features:
  - Historical production quantities (time series)
  - Day of week (categorical)
  - Meal period (categorical)
  - Food type (categorical)
  - Special events (binary flags)
  - Seasonal indicators

Prophet Components:
  - Trend: Piecewise linear or logistic growth
  - Seasonality: Fourier series for weekly/yearly patterns
  - Holidays/Events: Custom event effects
  - Uncertainty: MCMC sampling for confidence intervals

Output:
  - Predicted quantity (point estimate)
  - Confidence interval (lower, upper bounds)
  - Confidence score (based on interval width)
```

**Training Process**:
```javascript
// Pseudo-code for model training
async function trainPredictionModel(kitchenId, daysOfData = 90) {
  // 1. Fetch historical data
  const foodLogs = await FoodLog.find({
    kitchenId,
    createdAt: { $gte: new Date(Date.now() - daysOfData * 24 * 60 * 60 * 1000) }
  }).sort({ createdAt: 1 });
  
  // 2. Prepare training data
  const trainingData = foodLogs.map(log => ({
    ds: log.createdAt,           // Prophet requires 'ds' for date
    y: log.quantityProduced,     // Prophet requires 'y' for target
    dayOfWeek: log.createdAt.getDay(),
    mealPeriod: log.mealPeriod,
    foodType: log.foodType,
    specialEvent: log.specialEvent || 'none'
  }));
  
  // 3. Split data (80% train, 20% validation)
  const splitIndex = Math.floor(trainingData.length * 0.8);
  const trainSet = trainingData.slice(0, splitIndex);
  const validSet = trainingData.slice(splitIndex);
  
  // 4. Train Prophet model (via Python microservice or prophet-node)
  const model = await ProphetService.train({
    data: trainSet,
    seasonality: {
      weekly: true,
      yearly: false  // Need >1 year of data
    },
    holidays: await getSpecialEvents(kitchenId)
  });
  
  // 5. Validate model
  const predictions = await model.predict(validSet.map(d => d.ds));
  const mape = calculateMAPE(validSet.map(d => d.y), predictions);
  
  // 6. Save model if accuracy acceptable
  if (mape < 0.20) {  // <20% error threshold
    await saveModel(kitchenId, model, { mape, trainedAt: new Date() });
    return { success: true, mape, modelVersion: generateVersion() };
  } else {
    return { success: false, mape, reason: 'Accuracy below threshold' };
  }
}

function calculateMAPE(actual, predicted) {
  const errors = actual.map((a, i) => Math.abs((a - predicted[i]) / a));
  return errors.reduce((sum, e) => sum + e, 0) / errors.length;
}
```

**Retraining Schedule**:
- Automatic monthly retraining using most recent 90 days
- Triggered retraining when MAPE exceeds 25% on recent predictions
- Manual retraining available for admins

**Model Storage**:
- Serialized models stored in MongoDB GridFS or S3
- Model metadata (version, accuracy, training date) in DemandPattern collection
- Model versioning for rollback capability

---

### Pattern Detection Algorithm

**Purpose**: Identify recurring consumption patterns for better predictions

**Algorithm**: Statistical Pattern Recognition

```javascript
async function detectPatterns(kitchenId, minDays = 30) {
  // 1. Fetch historical data
  const foodLogs = await FoodLog.find({
    kitchenId,
    createdAt: { $gte: new Date(Date.now() - minDays * 24 * 60 * 60 * 1000) }
  });
  
  // 2. Group by dimensions
  const groups = groupBy(foodLogs, ['dayOfWeek', 'mealPeriod', 'foodType']);
  
  const patterns = [];
  
  for (const [key, logs] of Object.entries(groups)) {
    if (logs.length < 4) continue;  // Need at least 4 occurrences
    
    // 3. Calculate statistics
    const quantities = logs.map(l => l.quantityProduced);
    const mean = calculateMean(quantities);
    const stdDev = calculateStdDev(quantities);
    const cv = stdDev / mean;  // Coefficient of variation
    
    // 4. Determine confidence based on consistency
    let confidence;
    if (cv < 0.15) confidence = 0.9;       // Very consistent
    else if (cv < 0.25) confidence = 0.75; // Consistent
    else if (cv < 0.35) confidence = 0.6;  // Moderately consistent
    else confidence = 0.4;                 // Inconsistent
    
    // 5. Detect trend
    const trend = detectTrend(quantities);
    
    // 6. Detect seasonality using autocorrelation
    const seasonality = detectSeasonality(quantities);
    
    patterns.push({
      pattern: generatePatternName(key),
      ...parseKey(key),
      averageQuantity: mean,
      confidence,
      occurrences: logs.length,
      metadata: { trend, seasonality, variance: stdDev }
    });
  }
  
  // 7. Save patterns with confidence > 0.5
  const significantPatterns = patterns.filter(p => p.confidence > 0.5);
  await DemandPattern.insertMany(
    significantPatterns.map(p => ({ ...p, kitchenId, lastDetected: new Date() }))
  );
  
  return significantPatterns;
}

function detectTrend(values) {
  // Simple linear regression
  const n = values.length;
  const x = Array.from({ length: n }, (_, i) => i);
  const sumX = x.reduce((a, b) => a + b, 0);
  const sumY = values.reduce((a, b) => a + b, 0);
  const sumXY = x.reduce((sum, xi, i) => sum + xi * values[i], 0);
  const sumX2 = x.reduce((sum, xi) => sum + xi * xi, 0);
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  
  if (slope > 0.05) return 'increasing';
  if (slope < -0.05) return 'decreasing';
  return 'stable';
}

function detectSeasonality(values) {
  // Autocorrelation at lag 7 (weekly seasonality)
  if (values.length < 14) return 'none';
  
  const acf7 = autocorrelation(values, 7);
  
  if (acf7 > 0.5) return 'weekly';
  return 'none';
}
```

**Pattern Confidence Scoring**:
- Based on coefficient of variation (CV = σ/μ)
- CV < 0.15: High confidence (0.9)
- CV 0.15-0.25: Good confidence (0.75)
- CV 0.25-0.35: Moderate confidence (0.6)
- CV > 0.35: Low confidence (0.4)

---

### Anomaly Detection Algorithm

**Algorithm**: Statistical Z-Score with Adaptive Baseline

```javascript
async function detectAnomaly(foodLogId) {
  const foodLog = await FoodLog.findById(foodLogId);
  
  // 1. Get baseline statistics for this kitchen/context
  const baseline = await getBaseline(
    foodLog.kitchenId,
    foodLog.dayOfWeek,
    foodLog.mealPeriod
  );
  
  if (!baseline) {
    // Not enough historical data
    return { isAnomaly: false, reason: 'insufficient_baseline' };
  }
  
  // 2. Calculate Z-score
  const zScore = (foodLog.wastePercentage - baseline.mean) / baseline.stdDev;
  
  // 3. Determine if anomaly (threshold: 2 standard deviations)
  const isAnomaly = Math.abs(zScore) > 2;
  
  if (!isAnomaly) {
    return { isAnomaly: false };
  }
  
  // 4. Classify severity
  let severity;
  if (Math.abs(zScore) > 3) severity = 'high';
  else if (Math.abs(zScore) > 2.5) severity = 'medium';
  else severity = 'low';
  
  // 5. Calculate expected range
  const expectedRange = {
    lower: baseline.mean - 2 * baseline.stdDev,
    upper: baseline.mean + 2 * baseline.stdDev
  };
  
  // 6. Generate suggested actions
  const suggestedActions = generateSuggestions(foodLog, baseline, zScore);
  
  // 7. Update food log
  await FoodLog.updateOne(
    { _id: foodLogId },
    {
      anomalyDetected: true,
      anomalySeverity: severity
    }
  );
  
  // 8. Trigger real-time alert
  await triggerAlert({
    kitchenId: foodLog.kitchenId,
    type: 'anomaly',
    severity,
    data: {
      wastePercentage: foodLog.wastePercentage,
      expectedRange,
      zScore,
      suggestedActions
    }
  });
  
  return {
    isAnomaly: true,
    severity,
    expectedRange,
    actualValue: foodLog.wastePercentage,
    suggestedActions
  };
}

async function getBaseline(kitchenId, dayOfWeek, mealPeriod, windowDays = 30) {
  const startDate = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000);
  
  const historicalLogs = await FoodLog.find({
    kitchenId,
    dayOfWeek,
    mealPeriod,
    createdAt: { $gte: startDate },
    anomalyDetected: { $ne: true }  // Exclude previous anomalies
  });
  
  if (historicalLogs.length < 5) {
    return null;  // Need at least 5 data points
  }
  
  const wastePercentages = historicalLogs.map(l => l.wastePercentage);
  const mean = calculateMean(wastePercentages);
  const stdDev = calculateStdDev(wastePercentages);
  
  return { mean, stdDev, sampleSize: wastePercentages.length };
}

function generateSuggestions(foodLog, baseline, zScore) {
  const suggestions = [];
  
  if (zScore > 2) {
    // Higher than expected waste
    suggestions.push('Review production quantities for this meal period');
    suggestions.push('Check if demand patterns have changed recently');
    suggestions.push('Consider using predictive recommendations');
    
    if (foodLog.wastePercentage > 40) {
      suggestions.push('URGENT: Waste exceeds 40% - immediate review required');
    }
  } else {
    // Lower than expected waste (unusual efficiency)
    suggestions.push('Document what went well for future reference');
    suggestions.push('Consider if this represents a new normal pattern');
  }
  
  return suggestions;
}
```

**Baseline Update Schedule**:
- Daily automatic updates using 30-day rolling window
- Excludes previous anomalies from baseline calculation
- Context-aware baselines (by day-of-week and meal period)


## Correctness Properties

A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.

### Property 1: Food Log Data Capture Completeness

For any food log entry created by a Kitchen Manager, all required fields (food type, quantity produced, quantity leftover, timestamp, meal period) must be captured and stored in the database.

**Validates: Requirements 1.1, 1.4**

### Property 2: Quantity Validation Invariant

For any food log entry, the quantity leftover must never exceed the quantity produced (leftover ≤ produced).

**Validates: Requirements 1.2**

### Property 3: Validation Error Messages

For any invalid food log submission, the system must return a descriptive error message indicating the specific validation failure.

**Validates: Requirements 1.3**

### Property 4: Food Log Round-Trip Persistence

For any food log entry, storing it to the database and then retrieving it must produce an equivalent entry with all fields preserved.

**Validates: Requirements 1.4**

### Property 5: Waste Percentage Calculation

For any food log entry with produced quantity P and leftover quantity L, the calculated waste percentage must equal (L / P) × 100.

**Validates: Requirements 2.1**

### Property 6: Waste Percentage Storage

For any food log entry created, the calculated waste percentage must be stored with the entry and retrievable.

**Validates: Requirements 2.2**

### Property 7: High Waste Flagging

For any food log entry where waste percentage exceeds 30%, the entry must be flagged for review.

**Validates: Requirements 2.3**

### Property 8: Waste Percentage Aggregation

For any set of food logs within a time period, the calculated average waste percentage must equal the arithmetic mean of individual waste percentages.

**Validates: Requirements 2.4**

### Property 9: Pattern Confidence Range

For any detected demand pattern, the confidence score must be between 0 and 1 inclusive.

**Validates: Requirements 3.3**

### Property 10: High-Confidence Pattern Display

For any demand pattern with confidence score exceeding 0.7, the pattern must be displayed to the Kitchen Manager.

**Validates: Requirements 3.4**

### Property 11: Prediction Output Completeness

For any production recommendation request, the prediction model must generate output including predicted quantity and confidence intervals (lower and upper bounds).

**Validates: Requirements 4.1, 4.2**

### Property 12: Contextual Prediction Variation

For any two prediction requests with different contexts (day of week, meal period, or seasonal variation), the predictions should differ appropriately based on historical patterns.

**Validates: Requirements 4.3**

### Property 13: Low-Confidence Warning

For any prediction with confidence score below 0.6, the system must display a low-confidence warning to the user.

**Validates: Requirements 4.4**

### Property 14: Carbon Emission Calculation

For any food waste entry with waste quantity W kg and emission factor F, the calculated CO₂e impact must equal W × F.

**Validates: Requirements 5.2**

### Property 15: Default Emission Factor Fallback

For any food type without a specific emission factor, the carbon calculator must use the default factor of 2.53 kg CO₂e per kg.

**Validates: Requirements 5.4**

### Property 16: Carbon Aggregation Correctness

For any set of food waste entries, the aggregated carbon impact must equal the sum of individual CO₂e calculations.

**Validates: Requirements 5.5**

### Property 17: Emission Factor Temporal Consistency

For any emission factor update, calculations performed before the update must use the old factor, and calculations after must use the new factor.

**Validates: Requirements 5.7**

### Property 18: Anomaly Baseline Comparison

For any new food log entry, the anomaly detector must compare its waste percentage against the historical baseline for that kitchen context.

**Validates: Requirements 6.1**

### Property 19: Anomaly Alert Triggering

For any food log entry where waste percentage exceeds the baseline by more than 2 standard deviations, a real-time alert must be triggered.

**Validates: Requirements 6.2**

### Property 20: Alert Content Completeness

For any anomaly alert, the alert must include waste amount, expected range, and suggested actions.

**Validates: Requirements 6.4**

### Property 21: Rolling Window Baseline Calculation

For any baseline update, the statistics must be calculated using exactly the most recent 30 days of data, excluding previous anomalies.

**Validates: Requirements 6.5**

### Property 22: ESG Environmental Metrics Completeness

For any ESG dashboard data request, the environmental metrics must include total waste reduced, carbon emissions avoided, and biogas energy generated.

**Validates: Requirements 7.1**

### Property 23: ESG Social Metrics Completeness

For any ESG dashboard data request, the social impact metrics must include meals redistributed, NGO partnerships, and communities served.

**Validates: Requirements 7.2**

### Property 24: ESG Governance Metrics Completeness

For any ESG dashboard data request, the governance metrics must include compliance rates, audit completion, and data quality scores.

**Validates: Requirements 7.3**

### Property 25: ESG Dashboard Filtering

For any ESG dashboard request with filters (region, institution type, time period), the returned data must include only entries matching all specified filters.

**Validates: Requirements 7.5**

### Property 26: Compliance Report Content Completeness

For any generated compliance report, the report must include waste volumes, carbon impact, redistribution statistics, and biogas integration metrics.

**Validates: Requirements 8.2**

### Property 27: Report Checksum Inclusion

For any generated compliance report, the report must include a data validation checksum for audit verification.

**Validates: Requirements 8.6**

### Property 28: Biogas Redirection Logging

For any unsafe food redirection to a biogas plant, the system must log the volume and timestamp.

**Validates: Requirements 9.1**

### Property 29: Biogas Metrics Monitoring

For any biogas plant, the system must monitor and store throughput, efficiency metrics, and operational patterns.

**Validates: Requirements 9.2**

### Property 30: Biogas Maintenance Alert Triggering

For any biogas plant where efficiency metrics decline by more than 15% over 7 days, a maintenance alert must be generated.

**Validates: Requirements 9.3**

### Property 31: Maintenance Window Prediction

For any biogas plant with historical downtime data, the system must predict optimal maintenance windows based on historical patterns.

**Validates: Requirements 9.4**

### Property 32: Meal Redistribution Tracking

For any surplus food pickup by an NGO, the system must track the number of meals redistributed.

**Validates: Requirements 10.1**

### Property 33: People Served Calculation

For any food quantity Q kg redistributed, the calculated number of people served must equal Q / 0.4 (using standard meal equivalent of 0.4 kg per meal).

**Validates: Requirements 10.2**

### Property 34: NGO Partnership Counting

For any time period, the system must accurately count the number of active NGO partnerships and communities reached.

**Validates: Requirements 10.3**

### Property 35: Social Impact Aggregation

For any social impact metrics aggregated by region or institution type, the totals must equal the sum of individual contributions within each group.

**Validates: Requirements 10.4**

### Property 36: Social Impact Trend Calculation

For any social impact metric, the month-over-month trend must be calculated as ((current_month - previous_month) / previous_month) × 100.

**Validates: Requirements 10.5**

### Property 37: Social Impact Summary Generation

For any social impact summary request, the generated summary must contain all tracked social metrics.

**Validates: Requirements 10.6**

### Property 38: Benchmarking Performance Comparison

For any kitchen, the benchmarking service must calculate performance relative to industry average for the same institution type.

**Validates: Requirements 11.2**

### Property 39: Performance Categorization

For any kitchen performance percentile P, the category must be: "Excellent" if P ≥ 75, "Good" if 50 ≤ P < 75, "Average" if 25 ≤ P < 50, or "Needs Improvement" if P < 25.

**Validates: Requirements 11.3**

### Property 40: Peer Data Anonymization

For any peer comparison data, the returned data must not contain personally identifiable information about specific kitchens.

**Validates: Requirements 11.4**

### Property 41: Goal Creation and Storage

For any waste reduction goal set by a Kitchen Manager, the goal must be created with target percentage, period, and dates, and stored in the database.

**Validates: Requirements 12.1**

### Property 42: Goal Progress Calculation

For any active goal with baseline waste B and current waste C, the progress percentage must equal ((B - C) / B) × 100, capped at 100%.

**Validates: Requirements 12.2**

### Property 43: Goal Achievement Recording

For any goal where progress reaches or exceeds 100%, the system must record the achievement and notify the Kitchen Manager.

**Validates: Requirements 12.3**

### Property 44: Historical Achievement Rate Calculation

For any kitchen, the achievement rate must equal (number of achieved goals / total number of goals) × 100.

**Validates: Requirements 12.4**

### Property 45: Gamification Badge Awarding

For any goal achievement when gamification is enabled, the system must award an appropriate badge.

**Validates: Requirements 12.5**

### Property 46: Cost Savings Calculation

For any waste reduction amount W kg and cost-per-kg C, the calculated cost savings must equal W × C.

**Validates: Requirements 13.1**

### Property 47: Biogas Revenue Calculation

For any unsafe food redirection volume V kg, the estimated biogas revenue must be calculated based on V and configured energy rates.

**Validates: Requirements 13.2**

### Property 48: Total Economic Benefit Calculation

For any cost-benefit analysis, the total economic benefit must equal the sum of cost savings, biogas revenue, and carbon credit potential.

**Validates: Requirements 13.3**

### Property 49: Economic Projection Calculation

For any cost-benefit analysis, monthly and annual projections must be calculated from historical data trends.

**Validates: Requirements 13.4**

### Property 50: API Authentication Enforcement

For any API request without a valid OAuth 2.0 token, the system must reject the request with an authentication error.

**Validates: Requirements 14.2**

### Property 51: API Rate Limiting

For any API client exceeding 1000 requests per hour, subsequent requests must be rejected with a rate limit error.

**Validates: Requirements 14.3**

### Property 52: API Response Format

For any successful API request, the response must be in valid JSON format.

**Validates: Requirements 14.4**

### Property 53: API Access Logging

For any API request (successful or failed), an audit log entry must be created with request details.

**Validates: Requirements 14.6**

### Property 54: Dashboard Comparison Data Structure

For any comparison view request, the returned data must be structured to support displaying multiple institutions or time periods simultaneously.

**Validates: Requirements 15.4**

### Property 55: Audit Log Completeness

For any data modification, an audit log entry must be created containing user ID, timestamp, and changed values (before and after states).

**Validates: Requirements 16.1**

### Property 56: Audit Log Immutability

For any audit log entry, once created, it must not be modifiable or deletable.

**Validates: Requirements 16.2**

### Property 57: Audit Trail Completeness

For any entity, all historical modifications must be retrievable from the audit log.

**Validates: Requirements 16.3**

### Property 58: Data Quality Score Calculation

For any data quality assessment, the score must be calculated based on completeness, timeliness, and consistency metrics.

**Validates: Requirements 16.4**

### Property 59: Data Quality Alert Triggering

For any data quality score below 85%, an alert must be sent to administrators.

**Validates: Requirements 16.5**

### Property 60: Audit Log Export Tamper-Evidence

For any audit log export, the export must include tamper-evident features such as checksums or digital signatures.

**Validates: Requirements 16.6**

### Property 61: Multi-Language Report Generation

For any compliance report generation request when multi-language support is enabled, the report must be available in English, Spanish, and French.

**Validates: Requirements 17.1**

### Property 62: Language Preference Application

For any Government User with a selected language preference, all generated reports must use that language.

**Validates: Requirements 17.3**

### Property 63: Prediction Explanation Completeness

For any prediction generated, the system must display the top 3 contributing factors.

**Validates: Requirements 18.1**

### Property 64: Prediction Accuracy Metrics Availability

For any prediction model, historical accuracy metrics must be calculated and available for display.

**Validates: Requirements 18.2**

### Property 65: Prediction Deviation Explanation

For any prediction that differs significantly from recent patterns (deviation > 20%), an explanation for the deviation must be provided.

**Validates: Requirements 18.4**

### Property 66: Prediction Feedback Mechanism

For any prediction, the Kitchen Manager must be able to submit feedback on accuracy, and the feedback must be stored.

**Validates: Requirements 18.5**

### Property 67: Special Event Marking

For any date marked as a special event by a Kitchen Manager, the event must be stored with event type and date.

**Validates: Requirements 19.1**

### Property 68: Event-Based Prediction Adjustment

For any prediction request for a date marked as a special event, the prediction must differ from non-event predictions based on similar historical events.

**Validates: Requirements 19.2**

### Property 69: Seasonal Pattern Detection

For any kitchen with multiple years of data, the analytics engine must detect seasonal patterns across years.

**Validates: Requirements 19.3**

### Property 70: Seasonal Adjustment Application

For any prediction during a detected seasonal period, seasonal adjustment factors must be applied to the forecast.

**Validates: Requirements 19.4**

### Property 71: Data Deletion with Analytics Preservation

For any data deletion request, personal data must be removed while anonymized analytics data is preserved.

**Validates: Requirements 20.3**

### Property 72: Data Portability Export

For any data portability request, the system must export user data in standard formats (JSON or CSV).

**Validates: Requirements 20.4**


## Error Handling

### Input Validation Errors

**Food Log Validation**:
```javascript
class FoodLogValidationError extends Error {
  constructor(field, message) {
    super(`Invalid ${field}: ${message}`);
    this.name = 'FoodLogValidationError';
    this.field = field;
    this.statusCode = 400;
  }
}

// Validation rules
- quantityProduced: Must be positive number
- quantityLeftover: Must be non-negative and ≤ quantityProduced
- foodType: Must be non-empty string
- mealPeriod: Must be one of ['breakfast', 'lunch', 'dinner']
- timestamp: Must be valid date, not in future
```

**Prediction Request Validation**:
```javascript
class PredictionValidationError extends Error {
  constructor(message) {
    super(`Prediction request invalid: ${message}`);
    this.name = 'PredictionValidationError';
    this.statusCode = 400;
  }
}

// Validation rules
- kitchenId: Must be valid ObjectId and exist in database
- date: Must be valid future date within 30 days
- mealPeriod: Must be one of ['breakfast', 'lunch', 'dinner']
- foodType: Must be non-empty string
```

### ML Model Errors

**Insufficient Data Error**:
```javascript
class InsufficientDataError extends Error {
  constructor(required, available) {
    super(`Insufficient data: need ${required} days, have ${available} days`);
    this.name = 'InsufficientDataError';
    this.statusCode = 422;
    this.required = required;
    this.available = available;
  }
}

// Handling
- Return error with clear message
- Suggest minimum data requirements
- Provide fallback to simple averages if available
```

**Model Training Failure**:
```javascript
class ModelTrainingError extends Error {
  constructor(reason, details) {
    super(`Model training failed: ${reason}`);
    this.name = 'ModelTrainingError';
    this.statusCode = 500;
    this.details = details;
  }
}

// Handling
- Log detailed error for debugging
- Notify administrators
- Continue using previous model version
- Retry training with adjusted parameters
```

**Low Accuracy Warning**:
```javascript
class LowAccuracyWarning extends Error {
  constructor(mape, threshold) {
    super(`Model accuracy below threshold: MAPE ${mape} > ${threshold}`);
    this.name = 'LowAccuracyWarning';
    this.statusCode = 200;  // Not an error, but a warning
    this.mape = mape;
    this.threshold = threshold;
  }
}

// Handling
- Display warning to users
- Include confidence intervals
- Suggest manual review
- Continue with predictions but flag as low-confidence
```

### Data Processing Errors

**Aggregation Timeout**:
```javascript
class AggregationTimeoutError extends Error {
  constructor(operation, timeout) {
    super(`Aggregation timeout: ${operation} exceeded ${timeout}ms`);
    this.name = 'AggregationTimeoutError';
    this.statusCode = 504;
  }
}

// Handling
- Use cached results if available
- Suggest narrower date range
- Queue for background processing
- Return partial results with warning
```

**Missing Emission Factor**:
```javascript
class MissingEmissionFactorWarning extends Error {
  constructor(foodType, defaultUsed) {
    super(`No emission factor for ${foodType}, using default ${defaultUsed}`);
    this.name = 'MissingEmissionFactorWarning';
    this.statusCode = 200;
    this.foodType = foodType;
    this.defaultFactor = defaultUsed;
  }
}

// Handling
- Use default factor (2.53 kg CO2e/kg)
- Log warning for admin review
- Continue calculation
- Flag in report as estimated
```

### External Service Errors

**PDF Generation Failure**:
```javascript
class PDFGenerationError extends Error {
  constructor(reportId, reason) {
    super(`PDF generation failed for report ${reportId}: ${reason}`);
    this.name = 'PDFGenerationError';
    this.statusCode = 500;
  }
}

// Handling
- Retry up to 3 times with exponential backoff
- Offer CSV export as alternative
- Queue for manual review if persistent
- Notify user of delay
```

**Email Delivery Failure**:
```javascript
class EmailDeliveryError extends Error {
  constructor(recipient, reason) {
    super(`Email delivery failed to ${recipient}: ${reason}`);
    this.name = 'EmailDeliveryError';
    this.statusCode = 500;
  }
}

// Handling
- Retry with exponential backoff
- Store report for dashboard download
- Log failure for admin review
- Send in-app notification as fallback
```

**Third-Party API Error**:
```javascript
class ExternalAPIError extends Error {
  constructor(service, statusCode, message) {
    super(`External API error (${service}): ${statusCode} - ${message}`);
    this.name = 'ExternalAPIError';
    this.statusCode = 502;
    this.service = service;
  }
}

// Handling
- Implement circuit breaker pattern
- Use cached data if available
- Degrade gracefully (skip optional features)
- Alert administrators if persistent
```

### Real-Time Alert Errors

**Socket Connection Failure**:
```javascript
class SocketConnectionError extends Error {
  constructor(userId, reason) {
    super(`Socket connection failed for user ${userId}: ${reason}`);
    this.name = 'SocketConnectionError';
    this.statusCode = 500;
  }
}

// Handling
- Fall back to Firebase RTDB
- Store alert for next login
- Send email notification if critical
- Retry connection with exponential backoff
```

**Alert Delivery Timeout**:
```javascript
class AlertDeliveryTimeoutError extends Error {
  constructor(alertId, timeout) {
    super(`Alert ${alertId} delivery exceeded ${timeout}ms`);
    this.name = 'AlertDeliveryTimeoutError';
    this.statusCode = 504;
  }
}

// Handling
- Mark alert as pending
- Retry delivery
- Store in Firebase RTDB for polling
- Log for monitoring
```

### Database Errors

**Connection Pool Exhaustion**:
```javascript
class DatabaseConnectionError extends Error {
  constructor(message) {
    super(`Database connection error: ${message}`);
    this.name = 'DatabaseConnectionError';
    this.statusCode = 503;
  }
}

// Handling
- Implement connection pooling with limits
- Queue requests during high load
- Return cached data if available
- Scale database connections if persistent
```

**Query Timeout**:
```javascript
class QueryTimeoutError extends Error {
  constructor(query, timeout) {
    super(`Query timeout: ${query} exceeded ${timeout}ms`);
    this.name = 'QueryTimeoutError';
    this.statusCode = 504;
  }
}

// Handling
- Optimize query with better indexes
- Suggest narrower filters
- Use aggregation pipeline optimization
- Cache frequently accessed queries
```

### Error Response Format

All API errors follow consistent format:
```json
{
  "error": {
    "name": "ErrorName",
    "message": "Human-readable error message",
    "statusCode": 400,
    "field": "fieldName",  // For validation errors
    "details": {},         // Additional context
    "timestamp": "2024-01-15T10:30:00Z",
    "requestId": "uuid"
  }
}
```

### Error Logging Strategy

```javascript
// Error severity levels
const ErrorSeverity = {
  CRITICAL: 'critical',  // System down, data loss risk
  HIGH: 'high',          // Feature unavailable, user impact
  MEDIUM: 'medium',      // Degraded performance, workaround available
  LOW: 'low',            // Minor issue, no user impact
  INFO: 'info'           // Informational, not an error
};

// Logging implementation
function logError(error, context) {
  const logEntry = {
    timestamp: new Date(),
    severity: determineSeverity(error),
    name: error.name,
    message: error.message,
    stack: error.stack,
    context: {
      userId: context.userId,
      requestId: context.requestId,
      endpoint: context.endpoint,
      ...context.additional
    }
  };
  
  // Log to appropriate destination based on severity
  if (logEntry.severity === ErrorSeverity.CRITICAL) {
    logger.critical(logEntry);
    alertAdministrators(logEntry);
  } else if (logEntry.severity === ErrorSeverity.HIGH) {
    logger.error(logEntry);
    notifyOnCall(logEntry);
  } else {
    logger.warn(logEntry);
  }
  
  // Store in audit log for compliance
  AuditLog.create({
    entityType: 'Error',
    action: 'occurred',
    metadata: logEntry,
    timestamp: new Date(),
    immutable: true
  });
}
```


## Testing Strategy

### Dual Testing Approach

This feature requires both unit testing and property-based testing to ensure comprehensive coverage:

- **Unit tests**: Verify specific examples, edge cases, error conditions, and integration points
- **Property tests**: Verify universal properties across all inputs through randomization

Both approaches are complementary and necessary. Unit tests catch concrete bugs and validate specific scenarios, while property tests verify general correctness across a wide input space.

### Unit Testing

**Focus Areas**:
- Specific examples demonstrating correct behavior
- Edge cases (empty data, boundary values, special characters)
- Error conditions and validation failures
- Integration between components
- External service mocking

**Example Unit Tests**:

```javascript
// Food log validation
describe('FoodLog Validation', () => {
  it('should reject leftover exceeding produced quantity', () => {
    const invalidLog = { produced: 10, leftover: 15 };
    expect(() => validateFoodLog(invalidLog)).toThrow(FoodLogValidationError);
  });
  
  it('should accept valid food log', () => {
    const validLog = {
      foodType: 'rice',
      quantityProduced: 50,
      quantityLeftover: 5,
      mealPeriod: 'lunch',
      timestamp: new Date()
    };
    expect(() => validateFoodLog(validLog)).not.toThrow();
  });
  
  it('should handle zero leftover', () => {
    const log = { produced: 10, leftover: 0 };
    expect(calculateWastePercentage(log)).toBe(0);
  });
});

// Carbon calculation edge cases
describe('Carbon Calculator Edge Cases', () => {
  it('should use default factor for unknown food type', async () => {
    const result = await carbonCalculator.calculateEmissions('unknown_food', 10);
    expect(result.emissionFactor).toBe(2.53);
  });
  
  it('should handle zero waste', async () => {
    const result = await carbonCalculator.calculateEmissions('rice', 0);
    expect(result.co2eKg).toBe(0);
  });
});

// Anomaly detection edge cases
describe('Anomaly Detector Edge Cases', () => {
  it('should return insufficient baseline when less than 5 data points', async () => {
    const result = await anomalyDetector.detectAnomaly(foodLogId);
    expect(result.isAnomaly).toBe(false);
    expect(result.reason).toBe('insufficient_baseline');
  });
  
  it('should classify severity correctly at boundaries', () => {
    expect(classifySeverity(2.0)).toBe('low');
    expect(classifySeverity(2.5)).toBe('medium');
    expect(classifySeverity(3.0)).toBe('high');
  });
});

// Integration tests
describe('ESG Report Generation Integration', () => {
  it('should generate complete report with all sections', async () => {
    const report = await esgReporter.generateReport('monthly', new Date());
    expect(report.metrics.environmental).toBeDefined();
    expect(report.metrics.social).toBeDefined();
    expect(report.metrics.governance).toBeDefined();
    expect(report.checksum).toBeDefined();
  });
  
  it('should handle empty data gracefully', async () => {
    const report = await esgReporter.generateReport('monthly', new Date('2020-01-01'));
    expect(report.metrics.environmental.totalWasteReduced).toBe(0);
  });
});
```

### Property-Based Testing

**Library**: Use `fast-check` for JavaScript/TypeScript property-based testing

**Configuration**: Minimum 100 iterations per property test (due to randomization)

**Tagging**: Each property test must reference its design document property with format:
```javascript
// Feature: ai-analytics-esg-reporting, Property {number}: {property_text}
```

**Example Property Tests**:

```javascript
const fc = require('fast-check');

// Feature: ai-analytics-esg-reporting, Property 2: Quantity Validation Invariant
describe('Property: Quantity Validation Invariant', () => {
  it('leftover must never exceed produced for any valid quantities', () => {
    fc.assert(
      fc.property(
        fc.float({ min: 0, max: 1000 }),  // produced
        fc.float({ min: 0, max: 1000 }),  // leftover
        (produced, leftover) => {
          const foodLog = { quantityProduced: produced, quantityLeftover: leftover };
          
          if (leftover > produced) {
            // Should fail validation
            expect(() => validateFoodLog(foodLog)).toThrow();
          } else {
            // Should pass validation
            expect(() => validateFoodLog(foodLog)).not.toThrow();
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: ai-analytics-esg-reporting, Property 5: Waste Percentage Calculation
describe('Property: Waste Percentage Calculation', () => {
  it('waste percentage equals (leftover / produced) × 100 for all valid inputs', () => {
    fc.assert(
      fc.property(
        fc.float({ min: 0.1, max: 1000 }),  // produced (non-zero)
        fc.float({ min: 0, max: 1 }),       // leftover ratio
        (produced, ratio) => {
          const leftover = produced * ratio;
          const foodLog = { quantityProduced: produced, quantityLeftover: leftover };
          
          const calculated = calculateWastePercentage(foodLog);
          const expected = (leftover / produced) * 100;
          
          expect(calculated).toBeCloseTo(expected, 2);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: ai-analytics-esg-reporting, Property 4: Food Log Round-Trip Persistence
describe('Property: Food Log Round-Trip Persistence', () => {
  it('storing and retrieving preserves all fields for any valid food log', async () => {
    fc.assert(
      await fc.asyncProperty(
        fc.record({
          foodType: fc.string({ minLength: 1, maxLength: 50 }),
          quantityProduced: fc.float({ min: 0.1, max: 1000 }),
          quantityLeftover: fc.float({ min: 0, max: 1000 }),
          mealPeriod: fc.constantFrom('breakfast', 'lunch', 'dinner'),
          timestamp: fc.date()
        }),
        async (foodLogData) => {
          // Ensure leftover <= produced
          if (foodLogData.quantityLeftover > foodLogData.quantityProduced) {
            foodLogData.quantityLeftover = foodLogData.quantityProduced * 0.5;
          }
          
          // Store
          const saved = await FoodLog.create(foodLogData);
          
          // Retrieve
          const retrieved = await FoodLog.findById(saved._id);
          
          // Verify all fields preserved
          expect(retrieved.foodType).toBe(foodLogData.foodType);
          expect(retrieved.quantityProduced).toBeCloseTo(foodLogData.quantityProduced, 2);
          expect(retrieved.quantityLeftover).toBeCloseTo(foodLogData.quantityLeftover, 2);
          expect(retrieved.mealPeriod).toBe(foodLogData.mealPeriod);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: ai-analytics-esg-reporting, Property 14: Carbon Emission Calculation
describe('Property: Carbon Emission Calculation', () => {
  it('CO2e equals waste × emission factor for all inputs', () => {
    fc.assert(
      fc.property(
        fc.float({ min: 0, max: 1000 }),    // waste kg
        fc.float({ min: 0.1, max: 10 }),    // emission factor
        (wasteKg, factor) => {
          const result = calculateCarbonEmission(wasteKg, factor);
          const expected = wasteKg * factor;
          
          expect(result).toBeCloseTo(expected, 2);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: ai-analytics-esg-reporting, Property 9: Pattern Confidence Range
describe('Property: Pattern Confidence Range', () => {
  it('confidence scores must be between 0 and 1 for any detected pattern', async () => {
    fc.assert(
      await fc.asyncProperty(
        fc.array(
          fc.record({
            quantityProduced: fc.float({ min: 1, max: 100 }),
            dayOfWeek: fc.integer({ min: 0, max: 6 }),
            mealPeriod: fc.constantFrom('breakfast', 'lunch', 'dinner')
          }),
          { minLength: 10, maxLength: 100 }
        ),
        async (foodLogs) => {
          const patterns = await detectPatterns(foodLogs);
          
          patterns.forEach(pattern => {
            expect(pattern.confidence).toBeGreaterThanOrEqual(0);
            expect(pattern.confidence).toBeLessThanOrEqual(1);
          });
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: ai-analytics-esg-reporting, Property 16: Carbon Aggregation Correctness
describe('Property: Carbon Aggregation Correctness', () => {
  it('aggregated carbon equals sum of individual calculations for any set of entries', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            wasteKg: fc.float({ min: 0, max: 100 }),
            emissionFactor: fc.float({ min: 0.5, max: 5 })
          }),
          { minLength: 1, maxLength: 50 }
        ),
        (entries) => {
          const individualSum = entries.reduce(
            (sum, entry) => sum + (entry.wasteKg * entry.emissionFactor),
            0
          );
          
          const aggregated = aggregateCarbonEmissions(entries);
          
          expect(aggregated).toBeCloseTo(individualSum, 2);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: ai-analytics-esg-reporting, Property 33: People Served Calculation
describe('Property: People Served Calculation', () => {
  it('people served equals quantity / 0.4 for any food quantity', () => {
    fc.assert(
      fc.property(
        fc.float({ min: 0, max: 1000 }),  // food quantity kg
        (quantityKg) => {
          const peopleServed = calculatePeopleServed(quantityKg);
          const expected = quantityKg / 0.4;
          
          expect(peopleServed).toBeCloseTo(expected, 2);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: ai-analytics-esg-reporting, Property 39: Performance Categorization
describe('Property: Performance Categorization', () => {
  it('category assignment follows percentile rules for any percentile value', () => {
    fc.assert(
      fc.property(
        fc.float({ min: 0, max: 100 }),  // percentile
        (percentile) => {
          const category = categorizePerformance(percentile);
          
          if (percentile >= 75) {
            expect(category).toBe('Excellent');
          } else if (percentile >= 50) {
            expect(category).toBe('Good');
          } else if (percentile >= 25) {
            expect(category).toBe('Average');
          } else {
            expect(category).toBe('Needs Improvement');
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: ai-analytics-esg-reporting, Property 56: Audit Log Immutability
describe('Property: Audit Log Immutability', () => {
  it('audit logs cannot be modified after creation for any log entry', async () => {
    fc.assert(
      await fc.asyncProperty(
        fc.record({
          entityType: fc.string(),
          action: fc.constantFrom('create', 'update', 'delete'),
          userId: fc.string()
        }),
        async (logData) => {
          const log = await AuditLog.create({ ...logData, immutable: true });
          
          // Attempt to modify
          await expect(
            AuditLog.updateOne({ _id: log._id }, { action: 'modified' })
          ).rejects.toThrow();
          
          // Attempt to delete
          await expect(
            AuditLog.deleteOne({ _id: log._id })
          ).rejects.toThrow();
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

### Integration Testing

**Focus Areas**:
- End-to-end workflows (log food → detect anomaly → send alert)
- External service integration (email, PDF generation, third-party APIs)
- Real-time features (Socket.io, Firebase RTDB)
- Database transactions and consistency
- Performance under load

**Example Integration Tests**:

```javascript
describe('End-to-End: Anomaly Detection and Alert', () => {
  it('should detect anomaly and deliver alert within 30 seconds', async () => {
    // Setup: Create baseline data
    await createBaselineData(kitchenId, 30);
    
    // Action: Log anomalous waste
    const startTime = Date.now();
    const foodLog = await createFoodLog({
      kitchenId,
      quantityProduced: 100,
      quantityLeftover: 60,  // 60% waste (anomalous)
      mealPeriod: 'lunch'
    });
    
    // Assert: Alert received
    const alert = await waitForAlert(kitchenId, 30000);
    const duration = Date.now() - startTime;
    
    expect(alert).toBeDefined();
    expect(alert.severity).toBe('high');
    expect(duration).toBeLessThan(30000);
  });
});

describe('End-to-End: ESG Report Generation', () => {
  it('should generate complete report with all metrics', async () => {
    // Setup: Create test data
    await seedTestData();
    
    // Action: Generate report
    const report = await esgReporter.generateReport('monthly', new Date());
    
    // Assert: All sections present
    expect(report.metrics.environmental).toBeDefined();
    expect(report.metrics.social).toBeDefined();
    expect(report.metrics.governance).toBeDefined();
    expect(report.checksum).toMatch(/^[a-f0-9]{64}$/);  // SHA-256
    
    // Assert: Export works
    const pdfUrl = await esgReporter.exportReport(report.reportId, 'pdf');
    expect(pdfUrl).toMatch(/^https?:\/\//);
  });
});
```

### Performance Testing

**Benchmarks**:
- API response time: < 1 second (95th percentile)
- Dashboard load time: < 2 seconds
- Anomaly alert delivery: < 30 seconds
- Report generation: < 24 hours for monthly reports
- ML prediction: < 500ms

**Load Testing**:
- Simulate 1000 concurrent users
- Test with 1M+ food log entries
- Verify database query performance with indexes
- Test cache effectiveness

### Test Coverage Goals

- Unit test coverage: > 80% of code
- Property test coverage: All 72 correctness properties
- Integration test coverage: All critical user workflows
- API endpoint coverage: 100% of endpoints


## Security Architecture

### Authentication and Authorization

**Role-Based Access Control (RBAC)**:

```javascript
const permissions = {
  kitchen: [
    'foodlog:create',
    'foodlog:read:own',
    'analytics:read:own',
    'predictions:read:own',
    'goals:create:own',
    'goals:read:own',
    'benchmarking:read:own',
    'cost-benefit:read:own'
  ],
  ngo: [
    'pickup:create',
    'pickup:read:own',
    'social-impact:read:own'
  ],
  government: [
    'esg:read:all',
    'reports:generate',
    'reports:read:all',
    'analytics:read:all',
    'audit:read:all',
    'data-quality:read:all'
  ],
  admin: [
    '*:*'  // All permissions
  ]
};

// Middleware for permission checking
function requirePermission(permission) {
  return async (req, res, next) => {
    const userPermissions = permissions[req.user.role] || [];
    
    if (userPermissions.includes('*:*') || userPermissions.includes(permission)) {
      next();
    } else {
      res.status(403).json({ error: 'Insufficient permissions' });
    }
  };
}

// Usage in routes
router.get('/api/esg/dashboard', 
  authenticate,
  requirePermission('esg:read:all'),
  esgController.getDashboard
);
```

**JWT Token Structure**:
```json
{
  "sub": "user_id",
  "role": "kitchen|ngo|government|admin",
  "kitchenId": "kitchen_id",  // For kitchen role
  "permissions": ["foodlog:create", "analytics:read:own"],
  "iat": 1234567890,
  "exp": 1234571490
}
```

**OAuth 2.0 for Third-Party API**:
- Authorization Code flow for government users
- Client credentials flow for system-to-system integration
- Token expiration: 1 hour (access), 30 days (refresh)
- Scopes: `esg:read`, `reports:read`, `analytics:read`

### Data Encryption

**At Rest**:
- MongoDB: AES-256 encryption using MongoDB Enterprise encryption at rest
- Sensitive fields: Additional field-level encryption for PII
- Audit logs: Encrypted with separate key for compliance
- ML models: Encrypted in storage (S3/GridFS)

```javascript
// Field-level encryption for sensitive data
const sensitiveFieldsSchema = {
  email: { type: String, encrypted: true },
  phone: { type: String, encrypted: true },
  address: { type: String, encrypted: true }
};

// Encryption keys managed via AWS KMS or HashiCorp Vault
const encryptionKey = await keyManagementService.getKey('smartserve-data-encryption');
```

**In Transit**:
- TLS 1.3 for all API communications
- Certificate pinning for mobile apps
- WebSocket connections over WSS (TLS)
- Internal service communication over mTLS

```javascript
// Express TLS configuration
const tlsOptions = {
  minVersion: 'TLSv1.3',
  ciphers: [
    'TLS_AES_256_GCM_SHA384',
    'TLS_CHACHA20_POLY1305_SHA256',
    'TLS_AES_128_GCM_SHA256'
  ].join(':'),
  honorCipherOrder: true
};

https.createServer(tlsOptions, app).listen(443);
```

### API Security

**Rate Limiting**:
```javascript
const rateLimit = require('express-rate-limit');

// General API rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 100,  // 100 requests per window
  message: 'Too many requests, please try again later',
  standardHeaders: true,
  legacyHeaders: false
});

// Stricter limits for expensive operations
const analyticsLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,  // 1 hour
  max: 50,
  keyGenerator: (req) => req.user.id  // Per-user limiting
});

// Third-party API rate limiting
const externalApiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,  // 1 hour
  max: 1000,
  keyGenerator: (req) => req.oauth.clientId
});

app.use('/api/', apiLimiter);
app.use('/api/analytics/', analyticsLimiter);
app.use('/api/external/', externalApiLimiter);
```

**Input Sanitization**:
```javascript
const validator = require('validator');
const mongoSanitize = require('express-mongo-sanitize');

// Sanitize MongoDB queries
app.use(mongoSanitize());

// Input validation middleware
function sanitizeInput(req, res, next) {
  // Remove HTML tags
  if (req.body) {
    Object.keys(req.body).forEach(key => {
      if (typeof req.body[key] === 'string') {
        req.body[key] = validator.escape(req.body[key]);
      }
    });
  }
  
  // Validate ObjectIds
  if (req.params.id && !validator.isMongoId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid ID format' });
  }
  
  next();
}

app.use(sanitizeInput);
```

**CORS Configuration**:
```javascript
const cors = require('cors');

const corsOptions = {
  origin: (origin, callback) => {
    const allowedOrigins = [
      'https://smartserve.example.com',
      'https://admin.smartserve.example.com',
      'https://government.smartserve.example.com'
    ];
    
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  maxAge: 86400  // 24 hours
};

app.use(cors(corsOptions));
```

### Privacy Compliance

**GDPR Compliance**:

```javascript
// Data retention policy
const retentionPolicy = {
  operationalData: 7 * 365,  // 7 years
  personalData: 2 * 365,     // 2 years before anonymization
  auditLogs: 7 * 365,        // 7 years (immutable)
  analyticsData: Infinity    // Anonymized, kept indefinitely
};

// Anonymization service
class DataAnonymizationService {
  async anonymizeUser(userId) {
    // Replace PII with anonymized values
    await User.updateOne(
      { _id: userId },
      {
        email: `anonymized_${userId}@example.com`,
        phone: null,
        address: null,
        name: `User_${userId.substring(0, 8)}`
      }
    );
    
    // Keep operational data but anonymize references
    await FoodLog.updateMany(
      { createdBy: userId },
      { createdBy: null, anonymized: true }
    );
    
    // Audit the anonymization
    await AuditLog.create({
      entityType: 'User',
      entityId: userId,
      action: 'anonymize',
      timestamp: new Date(),
      immutable: true
    });
  }
  
  async deletePersonalData(userId) {
    // Remove personal data while preserving analytics
    const user = await User.findById(userId);
    
    // Export data for portability (GDPR right)
    const exportData = await this.exportUserData(userId);
    
    // Anonymize
    await this.anonymizeUser(userId);
    
    return exportData;
  }
  
  async exportUserData(userId) {
    // Gather all user data
    const user = await User.findById(userId);
    const foodLogs = await FoodLog.find({ createdBy: userId });
    const goals = await WasteGoal.find({ createdBy: userId });
    
    return {
      user: user.toObject(),
      foodLogs: foodLogs.map(l => l.toObject()),
      goals: goals.map(g => g.toObject()),
      exportedAt: new Date()
    };
  }
}
```

**CCPA Compliance**:
- Right to know: API endpoint for data access
- Right to delete: Automated deletion workflow
- Right to opt-out: Preference management
- Non-discrimination: No service degradation for privacy choices

### Audit Trail Security

**Immutability Enforcement**:
```javascript
// MongoDB schema with immutability
const auditLogSchema = new Schema({
  // ... fields ...
  immutable: { type: Boolean, default: true, immutable: true }
}, {
  timestamps: true,
  strict: true
});

// Prevent updates and deletes
auditLogSchema.pre('updateOne', function() {
  throw new Error('Audit logs are immutable');
});

auditLogSchema.pre('deleteOne', function() {
  throw new Error('Audit logs cannot be deleted');
});

// Blockchain-style chaining for tamper detection
auditLogSchema.methods.calculateHash = function() {
  const crypto = require('crypto');
  const data = JSON.stringify({
    entityType: this.entityType,
    entityId: this.entityId,
    action: this.action,
    timestamp: this.timestamp,
    previousHash: this.previousHash
  });
  return crypto.createHash('sha256').update(data).digest('hex');
};

// Verify chain integrity
async function verifyAuditChain() {
  const logs = await AuditLog.find().sort({ timestamp: 1 });
  
  for (let i = 1; i < logs.length; i++) {
    const expectedHash = logs[i].calculateHash();
    if (logs[i].hash !== expectedHash) {
      throw new Error(`Audit chain integrity violation at log ${logs[i]._id}`);
    }
    if (logs[i].previousHash !== logs[i-1].hash) {
      throw new Error(`Audit chain break between ${logs[i-1]._id} and ${logs[i]._id}`);
    }
  }
  
  return true;
}
```

### Secrets Management

```javascript
// Use environment variables and secret management service
const secrets = {
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  encryptionKey: process.env.ENCRYPTION_KEY,
  awsAccessKey: process.env.AWS_ACCESS_KEY,
  emailApiKey: process.env.EMAIL_API_KEY
};

// Rotate secrets regularly
async function rotateSecret(secretName) {
  const newSecret = generateSecureSecret();
  await secretManager.updateSecret(secretName, newSecret);
  
  // Audit secret rotation
  await AuditLog.create({
    entityType: 'Secret',
    action: 'rotate',
    metadata: { secretName },
    timestamp: new Date(),
    immutable: true
  });
}

// Secret rotation schedule: every 90 days
```


## Data Flow Diagrams

### Food Log Creation and Analytics Pipeline

```mermaid
sequenceDiagram
    participant KM as Kitchen Manager
    participant API as Express API
    participant Val as Validator
    participant FL as FoodLog Service
    participant CC as Carbon Calculator
    participant AD as Anomaly Detector
    participant DB as MongoDB
    participant WS as Socket.io
    participant Cache as Redis
    
    KM->>API: POST /api/foodlogs
    API->>Val: Validate input
    Val-->>API: Valid
    
    API->>FL: Create food log
    FL->>FL: Calculate waste %
    FL->>DB: Save food log
    DB-->>FL: Saved
    
    FL->>CC: Calculate carbon impact
    CC->>DB: Get emission factor
    DB-->>CC: Factor
    CC->>CC: Compute CO2e
    CC->>DB: Update food log
    
    FL->>AD: Check for anomaly
    AD->>DB: Get baseline stats
    DB-->>AD: Baseline
    AD->>AD: Calculate Z-score
    
    alt Is Anomaly
        AD->>DB: Update food log (flag)
        AD->>WS: Emit alert
        WS->>KM: Real-time alert
    end
    
    FL->>Cache: Invalidate analytics cache
    FL-->>API: Success
    API-->>KM: 201 Created
```

### Demand Prediction Flow

```mermaid
sequenceDiagram
    participant KM as Kitchen Manager
    participant API as Express API
    participant DP as Demand Predictor
    participant PT as Pattern Detector
    participant ML as ML Model
    participant DB as MongoDB
    participant Cache as Redis
    
    KM->>API: GET /api/analytics/predictions
    API->>Cache: Check cache
    
    alt Cache Hit
        Cache-->>API: Cached prediction
        API-->>KM: Return prediction
    else Cache Miss
        API->>DP: Request prediction
        
        DP->>DB: Get historical data (90 days)
        DB-->>DP: Food logs
        
        DP->>PT: Detect patterns
        PT->>PT: Statistical analysis
        PT-->>DP: Patterns
        
        DP->>ML: Generate forecast
        ML->>ML: Prophet prediction
        ML-->>DP: Prediction + confidence
        
        DP->>DP: Calculate contributing factors
        DP->>Cache: Store prediction (TTL: 1 hour)
        DP-->>API: Prediction result
        API-->>KM: Return prediction
    end
```

### ESG Report Generation Flow

```mermaid
sequenceDiagram
    participant GU as Government User
    participant API as Express API
    participant ESG as ESG Reporter
    participant DB as MongoDB
    participant PDF as PDF Generator
    participant Email as Email Service
    participant S3 as S3 Storage
    
    GU->>API: POST /api/esg/reports/generate
    API->>ESG: Generate report request
    
    ESG->>DB: Aggregate environmental metrics
    DB-->>ESG: Waste, carbon, biogas data
    
    ESG->>DB: Aggregate social metrics
    DB-->>ESG: Meals, NGOs, communities
    
    ESG->>DB: Aggregate governance metrics
    DB-->>ESG: Compliance, audit, quality
    
    ESG->>ESG: Calculate checksum
    ESG->>DB: Save report metadata
    
    par Parallel Processing
        ESG->>PDF: Generate PDF
        PDF-->>ESG: PDF file
        ESG->>S3: Upload PDF
        S3-->>ESG: Download URL
    and
        ESG->>Email: Send notification
        Email-->>GU: Email with link
    end
    
    ESG->>DB: Update report status (completed)
    ESG-->>API: Report ready
    API-->>GU: 200 OK with report ID
```

### Real-Time Anomaly Alert Flow

```mermaid
sequenceDiagram
    participant FL as FoodLog Service
    participant AD as Anomaly Detector
    participant DB as MongoDB
    participant RTDB as Firebase RTDB
    participant WS as Socket.io
    participant KM as Kitchen Manager
    participant Email as Email Service
    
    FL->>AD: New food log created
    AD->>DB: Get baseline (30-day window)
    DB-->>AD: Mean, StdDev
    
    AD->>AD: Calculate Z-score
    
    alt Z-score > 2σ
        AD->>AD: Classify severity
        AD->>AD: Generate suggestions
        
        AD->>DB: Update food log (flag anomaly)
        
        par Multi-Channel Alert
            AD->>WS: Emit real-time alert
            WS-->>KM: WebSocket notification
        and
            AD->>RTDB: Store alert
            RTDB-->>KM: Push notification
        and
            alt High Severity
                AD->>Email: Send email alert
                Email-->>KM: Email notification
            end
        end
        
        AD->>DB: Log alert in audit trail
    end
```

### ML Model Training and Deployment Flow

```mermaid
sequenceDiagram
    participant Scheduler as Cron Scheduler
    participant MT as Model Trainer
    participant DB as MongoDB
    participant ML as ML Service
    participant S3 as Model Storage
    participant DP as Demand Predictor
    
    Scheduler->>MT: Trigger monthly training
    
    MT->>DB: Fetch 90 days of data
    DB-->>MT: Historical food logs
    
    MT->>MT: Prepare training data
    MT->>MT: Split train/validation (80/20)
    
    MT->>ML: Train Prophet model
    ML->>ML: Fit model
    ML-->>MT: Trained model
    
    MT->>ML: Validate model
    ML->>ML: Calculate MAPE
    ML-->>MT: Accuracy metrics
    
    alt MAPE < 20%
        MT->>S3: Save model
        S3-->>MT: Model URL
        
        MT->>DB: Save model metadata
        MT->>DP: Update active model
        DP->>DP: Load new model
        
        MT->>DB: Log training success
    else MAPE >= 20%
        MT->>DB: Log training failure
        MT->>MT: Keep previous model
        MT->>Admin: Alert low accuracy
    end
```

### Biogas Predictive Maintenance Flow

```mermaid
sequenceDiagram
    participant Scheduler as Daily Scheduler
    participant Analytics as Analytics Engine
    participant DB as MongoDB
    participant Alert as Alert Service
    participant FM as Facility Manager
    participant Email as Email Service
    
    Scheduler->>Analytics: Check biogas metrics
    
    Analytics->>DB: Get 7-day efficiency data
    DB-->>Analytics: Efficiency metrics
    
    Analytics->>Analytics: Calculate trend
    Analytics->>Analytics: Detect decline
    
    alt Decline > 15%
        Analytics->>DB: Get maintenance history
        DB-->>Analytics: Past maintenance
        
        Analytics->>Analytics: Predict optimal window
        
        Analytics->>Alert: Create maintenance alert
        Alert->>DB: Save alert
        
        par Multi-Channel Notification
            Alert->>Email: Send email
            Email-->>FM: Maintenance alert
        and
            Alert->>DB: Create notification
        end
        
        Analytics->>DB: Log in audit trail
    end
```

### API Rate Limiting Flow

```mermaid
sequenceDiagram
    participant Client as API Client
    participant RL as Rate Limiter
    participant Cache as Redis
    participant API as Express API
    participant DB as MongoDB
    
    Client->>RL: API Request
    RL->>Cache: Get request count
    Cache-->>RL: Current count
    
    alt Under Limit
        RL->>Cache: Increment count
        RL->>API: Forward request
        API->>DB: Process request
        DB-->>API: Response
        API-->>Client: 200 OK
    else Over Limit
        RL->>DB: Log rate limit violation
        RL-->>Client: 429 Too Many Requests
    end
```


## Performance Optimization

### Caching Strategy

**Redis Cache Architecture**:

```javascript
const cacheConfig = {
  // Analytics queries (expensive aggregations)
  analytics: {
    ttl: 3600,  // 1 hour
    keys: [
      'analytics:kitchen:{kitchenId}:waste-trends:{period}',
      'analytics:kitchen:{kitchenId}:patterns',
      'analytics:predictions:{kitchenId}:{date}:{meal}:{food}'
    ]
  },
  
  // ESG dashboard metrics
  esg: {
    ttl: 1800,  // 30 minutes
    keys: [
      'esg:dashboard:{region}:{institutionType}:{period}',
      'esg:metrics:environmental:{filters}',
      'esg:metrics:social:{filters}',
      'esg:metrics:governance:{filters}'
    ]
  },
  
  // Benchmarking data (updated quarterly)
  benchmarking: {
    ttl: 86400,  // 24 hours
    keys: [
      'benchmark:{institutionType}:{metric}',
      'benchmark:peer-data:{institutionType}'
    ]
  },
  
  // Emission factors (rarely change)
  emissionFactors: {
    ttl: 604800,  // 7 days
    keys: [
      'emission-factor:{foodType}',
      'emission-factors:all'
    ]
  }
};

// Cache middleware
async function cacheMiddleware(req, res, next) {
  const cacheKey = generateCacheKey(req);
  
  try {
    const cached = await redis.get(cacheKey);
    if (cached) {
      return res.json(JSON.parse(cached));
    }
  } catch (error) {
    logger.warn('Cache read error', error);
  }
  
  // Store original res.json
  const originalJson = res.json.bind(res);
  
  // Override res.json to cache response
  res.json = (data) => {
    redis.setex(cacheKey, getTTL(req.path), JSON.stringify(data))
      .catch(err => logger.warn('Cache write error', err));
    return originalJson(data);
  };
  
  next();
}

// Cache invalidation on data changes
async function invalidateCache(pattern) {
  const keys = await redis.keys(pattern);
  if (keys.length > 0) {
    await redis.del(...keys);
  }
}

// Example: Invalidate kitchen analytics when new food log created
foodLogSchema.post('save', async function() {
  await invalidateCache(`analytics:kitchen:${this.kitchenId}:*`);
  await invalidateCache(`esg:*`);  // ESG metrics affected
});
```

### Database Query Optimization

**MongoDB Aggregation Pipeline Optimization**:

```javascript
// Optimized waste trends query
async function getWasteTrends(kitchenId, startDate, endDate) {
  return FoodLog.aggregate([
    // Stage 1: Filter early (uses index)
    {
      $match: {
        kitchenId: new ObjectId(kitchenId),
        createdAt: { $gte: startDate, $lte: endDate }
      }
    },
    
    // Stage 2: Project only needed fields
    {
      $project: {
        date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        wastePercentage: 1,
        carbonImpact: 1
      }
    },
    
    // Stage 3: Group by date
    {
      $group: {
        _id: '$date',
        avgWaste: { $avg: '$wastePercentage' },
        totalCarbon: { $sum: '$carbonImpact' },
        count: { $sum: 1 }
      }
    },
    
    // Stage 4: Sort
    { $sort: { _id: 1 } }
  ]).allowDiskUse(true);  // For large datasets
}

// Optimized ESG metrics aggregation
async function getESGMetrics(filters) {
  const pipeline = [];
  
  // Build match stage dynamically
  const matchStage = { $match: {} };
  if (filters.region) matchStage.$match.region = filters.region;
  if (filters.startDate) matchStage.$match.createdAt = { 
    $gte: filters.startDate, 
    $lte: filters.endDate 
  };
  pipeline.push(matchStage);
  
  // Use $facet for parallel aggregations
  pipeline.push({
    $facet: {
      environmental: [
        {
          $group: {
            _id: null,
            totalWasteReduced: { $sum: '$wasteReduced' },
            totalCarbonAvoided: { $sum: '$carbonImpact' }
          }
        }
      ],
      social: [
        {
          $lookup: {
            from: 'pickups',
            localField: '_id',
            foreignField: 'foodLogId',
            as: 'pickups'
          }
        },
        {
          $group: {
            _id: null,
            mealsRedistributed: { $sum: '$pickups.mealsProvided' }
          }
        }
      ]
    }
  });
  
  return FoodLog.aggregate(pipeline);
}
```

**Index Strategy**:

```javascript
// Compound indexes for common queries
db.foodlogs.createIndex({ kitchenId: 1, createdAt: -1 });
db.foodlogs.createIndex({ kitchenId: 1, mealPeriod: 1, createdAt: -1 });
db.foodlogs.createIndex({ anomalyDetected: 1, createdAt: -1 });
db.foodlogs.createIndex({ flaggedForReview: 1, createdAt: -1 });

// Text index for search
db.foodlogs.createIndex({ foodType: 'text' });

// Partial indexes for specific queries
db.foodlogs.createIndex(
  { wastePercentage: -1 },
  { partialFilterExpression: { wastePercentage: { $gt: 30 } } }
);

// TTL index for temporary data
db.sessions.createIndex({ createdAt: 1 }, { expireAfterSeconds: 86400 });

// Index monitoring
async function analyzeIndexUsage() {
  const stats = await db.foodlogs.aggregate([
    { $indexStats: {} }
  ]);
  
  stats.forEach(index => {
    if (index.accesses.ops < 100) {
      logger.warn(`Low usage index: ${index.name}`);
    }
  });
}
```

### Async Processing

**Background Job Queue**:

```javascript
const Bull = require('bull');

// Job queues
const reportQueue = new Bull('report-generation', {
  redis: redisConfig
});

const modelTrainingQueue = new Bull('model-training', {
  redis: redisConfig
});

const emailQueue = new Bull('email-notifications', {
  redis: redisConfig
});

// Report generation worker
reportQueue.process(async (job) => {
  const { period, endDate, filters, userId } = job.data;
  
  try {
    // Update progress
    job.progress(10);
    
    // Generate report
    const report = await esgReporter.generateReport(period, endDate, filters);
    job.progress(50);
    
    // Generate PDF
    const pdfUrl = await pdfGenerator.generate(report);
    job.progress(80);
    
    // Send notification
    await emailQueue.add({
      to: userId,
      template: 'report-ready',
      data: { reportId: report.reportId, downloadUrl: pdfUrl }
    });
    job.progress(100);
    
    return { reportId: report.reportId, pdfUrl };
  } catch (error) {
    logger.error('Report generation failed', error);
    throw error;
  }
});

// Model training worker
modelTrainingQueue.process(async (job) => {
  const { kitchenId, daysOfData } = job.data;
  
  const result = await modelTrainer.train(kitchenId, daysOfData);
  
  if (result.success) {
    await demandPredictor.loadModel(kitchenId, result.modelVersion);
  }
  
  return result;
});

// Schedule recurring jobs
reportQueue.add(
  'monthly-reports',
  { period: 'monthly' },
  { repeat: { cron: '0 0 1 * *' } }  // 1st of each month
);

modelTrainingQueue.add(
  'retrain-models',
  {},
  { repeat: { cron: '0 2 1 * *' } }  // 1st of each month at 2 AM
);
```

### Connection Pooling

```javascript
// MongoDB connection pool
const mongoOptions = {
  maxPoolSize: 50,
  minPoolSize: 10,
  maxIdleTimeMS: 30000,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000
};

mongoose.connect(process.env.MONGO_URI, mongoOptions);

// Redis connection pool
const redisPool = new Redis.Cluster([
  { host: 'redis-1', port: 6379 },
  { host: 'redis-2', port: 6379 },
  { host: 'redis-3', port: 6379 }
], {
  redisOptions: {
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
    connectTimeout: 10000
  },
  clusterRetryStrategy: (times) => Math.min(times * 100, 2000)
});
```

### Response Compression

```javascript
const compression = require('compression');

// Compress responses
app.use(compression({
  filter: (req, res) => {
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  },
  level: 6,  // Balance between speed and compression ratio
  threshold: 1024  // Only compress responses > 1KB
}));
```

### Load Balancing

```javascript
// PM2 cluster mode configuration
module.exports = {
  apps: [{
    name: 'smartserve-api',
    script: './server.js',
    instances: 'max',  // Use all CPU cores
    exec_mode: 'cluster',
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production'
    }
  }]
};

// Nginx load balancer configuration
/*
upstream smartserve_backend {
    least_conn;
    server api1.smartserve.com:3000 weight=3;
    server api2.smartserve.com:3000 weight=3;
    server api3.smartserve.com:3000 weight=2;
    
    keepalive 32;
}

server {
    listen 443 ssl http2;
    server_name api.smartserve.com;
    
    location / {
        proxy_pass http://smartserve_backend;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        
        # Timeouts
        proxy_connect_timeout 5s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
    
    # WebSocket support
    location /socket.io/ {
        proxy_pass http://smartserve_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
*/
```


## Deployment Strategy

### Infrastructure Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Load Balancer                        │
│                    (AWS ALB / Nginx)                         │
└────────────────┬────────────────────────────┬────────────────┘
                 │                            │
        ┌────────▼────────┐          ┌────────▼────────┐
        │   API Server 1   │          │   API Server 2   │
        │   (Node.js)      │          │   (Node.js)      │
        └────────┬─────────┘          └────────┬─────────┘
                 │                            │
        ┌────────▼────────────────────────────▼────────┐
        │           MongoDB Cluster (Replica Set)       │
        │   Primary + 2 Secondaries + Arbiter          │
        └────────┬────────────────────────────┬─────────┘
                 │                            │
        ┌────────▼────────┐          ┌────────▼────────┐
        │  Redis Cluster   │          │  Firebase RTDB  │
        │  (3 nodes)       │          │  (Real-time)    │
        └──────────────────┘          └─────────────────┘
```

### Container Configuration

**Docker Compose for Development**:

```yaml
version: '3.8'

services:
  api:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=development
      - MONGO_URI=mongodb://mongo:27017/smartserve
      - REDIS_URL=redis://redis:6379
    depends_on:
      - mongo
      - redis
    volumes:
      - ./src:/app/src
      - ./models:/app/models
    command: npm run dev

  mongo:
    image: mongo:6.0
    ports:
      - "27017:27017"
    volumes:
      - mongo-data:/data/db
    environment:
      - MONGO_INITDB_DATABASE=smartserve

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis-data:/data

  ml-service:
    build: ./ml-service
    ports:
      - "5000:5000"
    environment:
      - FLASK_ENV=development
    volumes:
      - ./ml-service:/app
      - ml-models:/models

volumes:
  mongo-data:
  redis-data:
  ml-models:
```

**Production Dockerfile**:

```dockerfile
# Multi-stage build for optimization
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY . .

# Build TypeScript (if applicable)
RUN npm run build

# Production stage
FROM node:18-alpine

WORKDIR /app

# Copy built application
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package*.json ./

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

USER nodejs

EXPOSE 3000

CMD ["node", "dist/server.js"]
```

### Kubernetes Deployment

**API Deployment**:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: smartserve-api
  namespace: production
spec:
  replicas: 3
  selector:
    matchLabels:
      app: smartserve-api
  template:
    metadata:
      labels:
        app: smartserve-api
    spec:
      containers:
      - name: api
        image: smartserve/api:latest
        ports:
        - containerPort: 3000
        env:
        - name: NODE_ENV
          value: "production"
        - name: MONGO_URI
          valueFrom:
            secretKeyRef:
              name: smartserve-secrets
              key: mongo-uri
        - name: REDIS_URL
          valueFrom:
            secretKeyRef:
              name: smartserve-secrets
              key: redis-url
        resources:
          requests:
            memory: "512Mi"
            cpu: "500m"
          limits:
            memory: "1Gi"
            cpu: "1000m"
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: smartserve-api-service
  namespace: production
spec:
  selector:
    app: smartserve-api
  ports:
  - protocol: TCP
    port: 80
    targetPort: 3000
  type: LoadBalancer
```

**ML Service Deployment**:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: smartserve-ml
  namespace: production
spec:
  replicas: 2
  selector:
    matchLabels:
      app: smartserve-ml
  template:
    metadata:
      labels:
        app: smartserve-ml
    spec:
      containers:
      - name: ml-service
        image: smartserve/ml-service:latest
        ports:
        - containerPort: 5000
        resources:
          requests:
            memory: "2Gi"
            cpu: "1000m"
          limits:
            memory: "4Gi"
            cpu: "2000m"
        volumeMounts:
        - name: model-storage
          mountPath: /models
      volumes:
      - name: model-storage
        persistentVolumeClaim:
          claimName: ml-models-pvc
```

### CI/CD Pipeline

**GitHub Actions Workflow**:

```yaml
name: CI/CD Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    
    services:
      mongodb:
        image: mongo:6.0
        ports:
          - 27017:27017
      redis:
        image: redis:7-alpine
        ports:
          - 6379:6379
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '18'
        cache: 'npm'
    
    - name: Install dependencies
      run: npm ci
    
    - name: Run linter
      run: npm run lint
    
    - name: Run unit tests
      run: npm run test:unit
      env:
        MONGO_URI: mongodb://localhost:27017/test
        REDIS_URL: redis://localhost:6379
    
    - name: Run property tests
      run: npm run test:property
    
    - name: Run integration tests
      run: npm run test:integration
    
    - name: Generate coverage report
      run: npm run test:coverage
    
    - name: Upload coverage to Codecov
      uses: codecov/codecov-action@v3

  build:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Set up Docker Buildx
      uses: docker/setup-buildx-action@v2
    
    - name: Login to Docker Hub
      uses: docker/login-action@v2
      with:
        username: ${{ secrets.DOCKER_USERNAME }}
        password: ${{ secrets.DOCKER_PASSWORD }}
    
    - name: Build and push API image
      uses: docker/build-push-action@v4
      with:
        context: .
        push: true
        tags: smartserve/api:${{ github.sha }},smartserve/api:latest
        cache-from: type=registry,ref=smartserve/api:latest
        cache-to: type=inline

  deploy:
    needs: build
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Configure AWS credentials
      uses: aws-actions/configure-aws-credentials@v2
      with:
        aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
        aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
        aws-region: us-east-1
    
    - name: Update kubeconfig
      run: aws eks update-kubeconfig --name smartserve-cluster
    
    - name: Deploy to Kubernetes
      run: |
        kubectl set image deployment/smartserve-api \
          api=smartserve/api:${{ github.sha }} \
          -n production
        kubectl rollout status deployment/smartserve-api -n production
    
    - name: Run smoke tests
      run: npm run test:smoke
      env:
        API_URL: https://api.smartserve.com
```

### Database Migration Strategy

```javascript
// Migration framework: migrate-mongo

// migrations/20240115-add-analytics-fields.js
module.exports = {
  async up(db) {
    // Add new fields to FoodLog collection
    await db.collection('foodlogs').updateMany(
      {},
      {
        $set: {
          wastePercentage: 0,
          carbonImpact: 0,
          anomalyDetected: false,
          flaggedForReview: false
        }
      }
    );
    
    // Create new indexes
    await db.collection('foodlogs').createIndex({ wastePercentage: -1 });
    await db.collection('foodlogs').createIndex({ anomalyDetected: 1, createdAt: -1 });
    
    // Create new collections
    await db.createCollection('demandpatterns');
    await db.createCollection('wastegoals');
    await db.createCollection('esgreports');
    await db.createCollection('auditlogs');
    await db.createCollection('emissionfactors');
    
    // Seed emission factors
    await db.collection('emissionfactors').insertMany([
      { foodType: 'rice', factor: 2.7, source: 'FAO 2021', region: 'global', isDefault: false },
      { foodType: 'vegetables', factor: 0.5, source: 'FAO 2021', region: 'global', isDefault: false },
      { foodType: 'meat', factor: 6.0, source: 'FAO 2021', region: 'global', isDefault: false },
      { foodType: 'default', factor: 2.53, source: 'UNEP 2021', region: 'global', isDefault: true }
      // ... more factors
    ]);
  },
  
  async down(db) {
    // Rollback changes
    await db.collection('foodlogs').updateMany(
      {},
      {
        $unset: {
          wastePercentage: '',
          carbonImpact: '',
          anomalyDetected: '',
          flaggedForReview: ''
        }
      }
    );
    
    await db.collection('foodlogs').dropIndex('wastePercentage_-1');
    await db.collection('foodlogs').dropIndex('anomalyDetected_1_createdAt_-1');
    
    await db.collection('demandpatterns').drop();
    await db.collection('wastegoals').drop();
    await db.collection('esgreports').drop();
    await db.collection('auditlogs').drop();
    await db.collection('emissionfactors').drop();
  }
};

// Run migrations
// npx migrate-mongo up
```

### Monitoring and Observability

**Prometheus Metrics**:

```javascript
const promClient = require('prom-client');

// Create metrics
const httpRequestDuration = new promClient.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code']
});

const predictionAccuracy = new promClient.Gauge({
  name: 'prediction_accuracy_mape',
  help: 'Mean Absolute Percentage Error of predictions',
  labelNames: ['kitchen_id']
});

const anomalyDetectionRate = new promClient.Counter({
  name: 'anomaly_detections_total',
  help: 'Total number of anomalies detected',
  labelNames: ['severity']
});

const cacheHitRate = new promClient.Counter({
  name: 'cache_hits_total',
  help: 'Total number of cache hits',
  labelNames: ['cache_type']
});

// Middleware to track request duration
app.use((req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    httpRequestDuration
      .labels(req.method, req.route?.path || req.path, res.statusCode)
      .observe(duration);
  });
  
  next();
});

// Expose metrics endpoint
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', promClient.register.contentType);
  res.end(await promClient.register.metrics());
});
```

**Logging with Winston**:

```javascript
const winston = require('winston');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'smartserve-api' },
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// Structured logging
logger.info('Prediction generated', {
  kitchenId: 'abc123',
  predictedQuantity: 50,
  confidence: 0.85,
  duration: 234
});
```

### Rollback Strategy

```bash
# Kubernetes rollback
kubectl rollout undo deployment/smartserve-api -n production

# Rollback to specific revision
kubectl rollout undo deployment/smartserve-api --to-revision=2 -n production

# Database migration rollback
npx migrate-mongo down

# Feature flag rollback (if using feature flags)
curl -X POST https://api.smartserve.com/admin/features/ai-analytics/disable \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

### Health Checks

```javascript
// Health check endpoints
app.get('/health', async (req, res) => {
  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    checks: {}
  };
  
  try {
    // Check MongoDB
    await mongoose.connection.db.admin().ping();
    health.checks.mongodb = 'ok';
  } catch (error) {
    health.checks.mongodb = 'error';
    health.status = 'degraded';
  }
  
  try {
    // Check Redis
    await redis.ping();
    health.checks.redis = 'ok';
  } catch (error) {
    health.checks.redis = 'error';
    health.status = 'degraded';
  }
  
  const statusCode = health.status === 'ok' ? 200 : 503;
  res.status(statusCode).json(health);
});

app.get('/ready', async (req, res) => {
  // Check if service is ready to accept traffic
  const ready = {
    status: 'ready',
    checks: {
      database: false,
      cache: false,
      mlModel: false
    }
  };
  
  try {
    await mongoose.connection.db.admin().ping();
    ready.checks.database = true;
    
    await redis.ping();
    ready.checks.cache = true;
    
    // Check if ML model is loaded
    const modelLoaded = await demandPredictor.isModelLoaded();
    ready.checks.mlModel = modelLoaded;
    
    if (ready.checks.database && ready.checks.cache && ready.checks.mlModel) {
      res.status(200).json(ready);
    } else {
      res.status(503).json(ready);
    }
  } catch (error) {
    res.status(503).json({ status: 'not ready', error: error.message });
  }
});
```


## Implementation Phases

### Phase 1: Foundation (Weeks 1-3)

**Goals**: Set up core infrastructure and enhanced data models

**Tasks**:
1. Database schema updates
   - Add new fields to FoodLog model
   - Create new collections (DemandPattern, WasteGoal, ESGReport, AuditLog, EmissionFactor)
   - Create indexes for analytics queries
   - Seed emission factors data

2. Enhanced food log API
   - Update validation logic
   - Implement waste percentage calculation
   - Add carbon impact calculation
   - Implement audit logging

3. Infrastructure setup
   - Set up Redis cache
   - Configure job queues (Bull)
   - Set up ML service environment
   - Configure monitoring (Prometheus, Winston)

**Deliverables**:
- Updated database schema with migrations
- Enhanced food log creation endpoint
- Basic audit logging
- Development environment setup

**Testing**:
- Unit tests for validation logic
- Property tests for waste percentage calculation
- Integration tests for food log creation flow

---

### Phase 2: Analytics Engine (Weeks 4-6)

**Goals**: Implement pattern detection and anomaly detection

**Tasks**:
1. Pattern detection service
   - Implement statistical pattern recognition
   - Create pattern confidence scoring
   - Build pattern storage and retrieval
   - Schedule weekly pattern updates

2. Anomaly detection service
   - Implement Z-score anomaly detection
   - Create baseline calculation logic
   - Build severity classification
   - Implement suggestion generation

3. Real-time alerts
   - Set up Socket.io for real-time notifications
   - Integrate Firebase RTDB for alert storage
   - Implement multi-channel alert delivery
   - Create alert acknowledgment flow

**Deliverables**:
- Pattern detection service with API endpoints
- Anomaly detection with real-time alerts
- Kitchen dashboard anomaly alert component

**Testing**:
- Property tests for pattern confidence ranges
- Property tests for anomaly detection thresholds
- Integration tests for alert delivery
- Performance tests for real-time delivery (<30s)

---

### Phase 3: Predictive Analytics (Weeks 7-9)

**Goals**: Implement ML-based demand forecasting

**Tasks**:
1. ML model development
   - Set up Prophet forecasting model
   - Implement training pipeline
   - Create validation framework
   - Build model versioning system

2. Prediction service
   - Implement prediction API
   - Add confidence interval calculation
   - Create contributing factors analysis
   - Build model retraining scheduler

3. Frontend integration
   - Create predictive analytics widget
   - Build prediction request interface
   - Implement low-confidence warnings
   - Add prediction feedback mechanism

**Deliverables**:
- Trained demand prediction models
- Prediction API endpoints
- Kitchen dashboard prediction widget
- Model training automation

**Testing**:
- Property tests for prediction output completeness
- Model accuracy validation (MAPE < 20%)
- Integration tests for prediction flow
- Load tests for prediction performance

---

### Phase 4: ESG Reporting (Weeks 10-12)

**Goals**: Build comprehensive ESG reporting system

**Tasks**:
1. ESG metrics aggregation
   - Implement environmental metrics calculation
   - Build social impact tracking
   - Create governance metrics
   - Develop data quality scoring

2. Report generation
   - Create report template system
   - Implement PDF generation
   - Build multi-language support
   - Add checksum calculation

3. ESG dashboard
   - Create government dashboard UI
   - Build interactive charts (Recharts)
   - Implement filtering and drill-down
   - Add export functionality

**Deliverables**:
- ESG metrics API endpoints
- Automated report generation
- Government ESG dashboard
- Multi-language report support

**Testing**:
- Property tests for metrics aggregation
- Property tests for report completeness
- Integration tests for report generation
- Performance tests for dashboard load time (<2s)

---

### Phase 5: Benchmarking & Goals (Weeks 13-14)

**Goals**: Implement performance comparison and goal tracking

**Tasks**:
1. Benchmarking service
   - Load industry benchmark data
   - Implement performance comparison
   - Create percentile calculation
   - Build peer anonymization

2. Goal tracking
   - Implement goal creation and storage
   - Build progress calculation
   - Create achievement recording
   - Add gamification badges (optional)

3. Cost-benefit analysis
   - Implement economic calculations
   - Build projection models
   - Create configurable parameters
   - Add visualization components

**Deliverables**:
- Benchmarking API and UI components
- Goal tracking system
- Cost-benefit analysis tools
- Kitchen dashboard enhancements

**Testing**:
- Property tests for performance categorization
- Property tests for goal progress calculation
- Property tests for cost calculations
- Integration tests for goal achievement flow

---

### Phase 6: Security & Compliance (Weeks 15-16)

**Goals**: Implement security features and compliance requirements

**Tasks**:
1. Security hardening
   - Implement OAuth 2.0 for third-party API
   - Add rate limiting
   - Enhance input sanitization
   - Configure CORS properly

2. Privacy compliance
   - Implement data anonymization
   - Build data export functionality
   - Create deletion workflow
   - Add consent management

3. Audit trail enhancement
   - Implement immutability enforcement
   - Add blockchain-style chaining
   - Create tamper-evident exports
   - Build audit verification tools

**Deliverables**:
- OAuth 2.0 third-party API
- GDPR/CCPA compliance features
- Enhanced audit trail system
- Security documentation

**Testing**:
- Property tests for audit log immutability
- Property tests for API authentication
- Security penetration testing
- Compliance validation

---

### Phase 7: Optimization & Polish (Weeks 17-18)

**Goals**: Performance optimization and production readiness

**Tasks**:
1. Performance optimization
   - Implement caching strategy
   - Optimize database queries
   - Add connection pooling
   - Configure load balancing

2. Monitoring and observability
   - Set up Prometheus metrics
   - Configure alerting rules
   - Implement structured logging
   - Create dashboards (Grafana)

3. Documentation
   - API documentation (OpenAPI/Swagger)
   - Deployment guides
   - User manuals
   - Admin guides

**Deliverables**:
- Optimized system performance
- Monitoring and alerting setup
- Complete documentation
- Production deployment

**Testing**:
- Load testing (1000 concurrent users)
- Performance benchmarking
- Stress testing
- Disaster recovery testing

---

## Success Metrics

### Technical Metrics

- **Prediction Accuracy**: MAPE < 20% on validation data
- **API Response Time**: 95th percentile < 1 second
- **Dashboard Load Time**: < 2 seconds
- **Anomaly Alert Delivery**: < 30 seconds
- **Report Generation**: < 24 hours for monthly reports
- **System Uptime**: > 99.9%
- **Test Coverage**: > 80% code coverage
- **Property Test Coverage**: All 72 properties tested

### Business Metrics

- **Waste Reduction**: 15% average reduction across kitchens using predictions
- **User Adoption**: 70% of kitchens using predictive features within 3 months
- **Report Generation**: 100% automated compliance reports delivered on time
- **Data Quality**: Average data quality score > 90%
- **User Satisfaction**: NPS score > 50 for analytics features

### Compliance Metrics

- **Audit Trail Completeness**: 100% of data modifications logged
- **Privacy Compliance**: Zero GDPR/CCPA violations
- **Security Incidents**: Zero critical security incidents
- **Data Retention**: 100% compliance with retention policies

---

## Risks and Mitigation

### Technical Risks

**Risk**: ML model accuracy below threshold
- **Mitigation**: Implement fallback to statistical averages; provide confidence warnings; continuous model monitoring and retraining

**Risk**: Real-time alert delivery failures
- **Mitigation**: Multi-channel delivery (Socket.io, Firebase, email); store alerts for retrieval; implement retry logic

**Risk**: Database performance degradation with large datasets
- **Mitigation**: Proper indexing strategy; query optimization; caching; database sharding if needed

**Risk**: Third-party service failures (PDF generation, email)
- **Mitigation**: Implement circuit breakers; provide alternative formats; queue for retry; graceful degradation

### Business Risks

**Risk**: Low user adoption of predictive features
- **Mitigation**: User training programs; clear value demonstration; gradual rollout; feedback collection

**Risk**: Data quality issues affecting analytics
- **Mitigation**: Input validation; data quality scoring; automated alerts; user education

**Risk**: Compliance violations
- **Mitigation**: Regular audits; automated compliance checks; legal review; privacy impact assessments

### Operational Risks

**Risk**: Insufficient infrastructure capacity
- **Mitigation**: Auto-scaling configuration; capacity planning; load testing; monitoring and alerting

**Risk**: Team knowledge gaps
- **Mitigation**: Training programs; documentation; pair programming; code reviews

---

## Conclusion

This design document provides a comprehensive blueprint for implementing AI-powered analytics and ESG reporting capabilities in the SmartServe platform. The system is architected for:

- **Accuracy**: ML-based predictions with <20% error, scientifically-validated carbon calculations
- **Performance**: Sub-second API responses, real-time alerts, efficient data processing
- **Scalability**: Supports thousands of kitchens with millions of data points
- **Compliance**: GDPR/CCPA compliant with 7-year audit trails and data encryption
- **Extensibility**: Modular architecture supporting future enhancements
- **Reliability**: 99.9% uptime with comprehensive error handling and monitoring

The phased implementation approach allows for iterative development, testing, and validation while delivering value incrementally. Each phase builds upon the previous, ensuring a solid foundation for advanced features.

Key success factors:
1. Rigorous testing (unit, property-based, integration, performance)
2. Continuous monitoring and optimization
3. User feedback integration
4. Regular security audits
5. Comprehensive documentation
6. Team training and knowledge sharing

With this design, SmartServe will provide government agencies and institutions with powerful tools to reduce food waste, track environmental impact, and demonstrate social value through data-driven insights and automated compliance reporting.

