# ESG Feature Flow Diagram

## User Journey: Government User

```
┌─────────────────────────────────────────────────────────────┐
│                    Login as Government User                  │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                   Government Dashboard                       │
│  • Platform statistics                                       │
│  • Compliance metrics                                        │
│  • [🌍 ESG Dashboard] button ← NEW                          │
│  • [Generate Reports] button                                 │
└─────────────────────────────────────────────────────────────┘
                              ↓
                    ┌─────────┴─────────┐
                    ↓                   ↓
    ┌───────────────────────┐  ┌───────────────────────┐
    │   ESG Dashboard       │  │  Report Generator     │
    │   /government/esg     │  │  /government/reports  │
    └───────────────────────┘  └───────────────────────┘
                ↓                          ↓
    ┌───────────────────────┐  ┌───────────────────────┐
    │ Environmental Metrics │  │ Configure Report      │
    │ • Waste reduced       │  │ • Period (M/Q/A)      │
    │ • CO₂ avoided         │  │ • End date            │
    │ • Biogas energy       │  │ • Language (EN/ES/FR) │
    │ • Water saved         │  │ • Filters             │
    └───────────────────────┘  └───────────────────────┘
                ↓                          ↓
    ┌───────────────────────┐  ┌───────────────────────┐
    │ Social Metrics        │  │ Generate Report       │
    │ • Meals redistributed │  │ • POST /api/esg/...   │
    │ • People served       │  │ • Get reportId        │
    │ • NGO partnerships    │  │ • Show checksum       │
    │ • Communities reached │  └───────────────────────┘
    └───────────────────────┘              ↓
                ↓                  ┌───────────────────────┐
    ┌───────────────────────┐    │ Download Report       │
    │ Governance Metrics    │    │ • JSON format         │
    │ • Compliance rate     │    │ • CSV format          │
    │ • Data quality score  │    │ • PDF (coming soon)   │
    │ • Audit completion    │    └───────────────────────┘
    └───────────────────────┘
                ↓
    ┌───────────────────────┐
    │ Apply Filters         │
    │ • Region              │
    │ • Institution type    │
    │ • Date range          │
    └───────────────────────┘
```

## User Journey: Kitchen Manager

```
┌─────────────────────────────────────────────────────────────┐
│                  Login as Kitchen Manager                    │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                     Kitchen Dashboard                        │
│  • Recent food logs                                          │
│  • Surplus listings                                          │
│  • Analytics link                                            │
└─────────────────────────────────────────────────────────────┘
                              ↓
                    ┌─────────┴─────────┐
                    ↓                   ↓
    ┌───────────────────────┐  ┌───────────────────────┐
    │   Create Food Log     │  │   View Analytics      │
    │   /kitchen/food-log   │  │   /kitchen/analytics  │
    └───────────────────────┘  └───────────────────────┘
                ↓                          ↓
    ┌───────────────────────┐  ┌───────────────────────┐
    │ Fill Form             │  │ Carbon Footprint      │
    │ • Date, meal type     │  │ • CO₂ saved           │
    │ • Food items          │  │ • Water saved         │
    │ • Quantities          │  │ • Trees equivalent    │
    └───────────────────────┘  │ • Meals provided      │
                ↓              └───────────────────────┘
    ┌───────────────────────┐              ↓
    │ Submit Form           │  ┌───────────────────────┐
    │ • POST /api/foodlog   │  │ Waste Trends          │
    └───────────────────────┘  │ • Daily/weekly/monthly│
                ↓              │ • Flagged entries     │
    ┌───────────────────────┐  │ • Cost loss           │
    │ Auto-Calculated ← NEW │  └───────────────────────┘
    │ • wastePercentage     │              ↓
    │ • carbonImpact        │  ┌───────────────────────┐
    │ • emissionFactor      │  │ Top Wasted Items      │
    │ • flaggedForReview    │  │ • Prioritized list    │
    └───────────────────────┘  │ • Reduction targets   │
                ↓              └───────────────────────┘
    ┌───────────────────────┐
    │ Display Results       │
    │ [CarbonImpactCard]    │
    │ • Waste: 18.5%        │
    │ • CO₂e: 30.5 kg       │
    │ • Factor: 2.53 kg/kg  │
    │ • Status: ✅ Normal   │
    └───────────────────────┘
```

## Data Flow: Backend to Frontend

```
┌─────────────────────────────────────────────────────────────┐
│                         Backend API                          │
└─────────────────────────────────────────────────────────────┘
                              ↓
    ┌─────────────────────────────────────────────────┐
    │              ESG API Endpoints                  │
    │  • GET /api/esg/dashboard                       │
    │  • POST /api/esg/reports/generate               │
    │  • GET /api/esg/reports/:id                     │
    │  • GET /api/esg/reports/:id/export              │
    │  • GET /api/esg/data-quality                    │
    └─────────────────────────────────────────────────┘
                              ↓
    ┌─────────────────────────────────────────────────┐
    │              ESGReporter Service                │
    │  • getDashboardMetrics()                        │
    │  • generateReport()                             │
    │  • _aggregateEnvironmentalMetrics()             │
    │  • _aggregateSocialMetrics()                    │
    │  • _aggregateGovernanceMetrics()                │
    │  • _calculateDataQualityScore()                 │
    └─────────────────────────────────────────────────┘
                              ↓
    ┌─────────────────────────────────────────────────┐
    │            CarbonCalculator Service             │
    │  • getEmissionFactor()                          │
    │  • calculateEmissions()                         │
    │  • aggregateEmissions()                         │
    │  • calculateFoodLogImpact()                     │
    └─────────────────────────────────────────────────┘
                              ↓
    ┌─────────────────────────────────────────────────┐
    │                 Database Models                 │
    │  • FoodLog (enhanced with analytics fields)     │
    │  • ESGReport                                    │
    │  • EmissionFactor                               │
    │  • AuditLog                                     │
    │  • Pickup (for social metrics)                  │
    └─────────────────────────────────────────────────┘
                              ↓
    ┌─────────────────────────────────────────────────┐
    │                  Frontend Pages                 │
    │  • ESGDashboard.jsx                             │
    │  • ESGReportGenerator.jsx                       │
    │  • KitchenAnalytics.jsx (enhanced)              │
    └─────────────────────────────────────────────────┘
```

## Component Hierarchy

```
App.jsx
├── Navbar.jsx (updated with ESG link)
├── GovernmentDashboard.jsx (updated with ESG button)
├── ESGDashboard.jsx ← NEW
│   ├── Filter controls
│   ├── Environmental metrics cards
│   ├── Social metrics cards
│   ├── Governance metrics cards
│   ├── Recharts (BarChart, PieChart)
│   └── Breakdown tables
├── ESGReportGenerator.jsx ← NEW
│   ├── Report configuration form
│   ├── Filter options
│   ├── Generate button
│   ├── Report preview
│   └── Download buttons
└── CarbonImpactCard.jsx ← NEW
    ├── Waste percentage display
    ├── Carbon impact display
    ├── Emission factor display
    └── Warning badges
```

## Key Metrics Calculated

```
Environmental Metrics:
├── Total Waste Reduced = Σ(totalLeftover) from FoodLogs
├── Carbon Emissions Avoided = Σ(carbonImpact) from FoodLogs
├── Biogas Energy = totalLeftover × 0.5 kWh/kg
└── Water Saved = totalLeftover × 1500 L/kg

Social Metrics:
├── Meals Redistributed = Σ(food weight) / 0.4 kg per meal
├── People Served = Meals Redistributed (1:1 ratio)
├── NGO Partnerships = COUNT(DISTINCT ngoId)
└── Communities Reached = COUNT(DISTINCT city)

Governance Metrics:
├── Compliance Rate = (compliant logs / total logs) × 100
├── Data Quality Score = (completeness×0.4 + timeliness×0.3 + consistency×0.3)
├── Audit Completion = (logs with audit / total logs) × 100
└── Average Response Time = AVG(audit time - log creation time)
```
