# Database Migrations

This directory contains database migration scripts for the SmartServe platform.

## Running Migrations

### Apply Migrations (Up)
```bash
cd backend
node migrations/migrate.js up
```

### Rollback Migrations (Down)
```bash
cd backend
node migrations/migrate.js down
```

## Migration Files

### 001_add_analytics_fields.js
Adds AI Analytics & ESG Reporting fields and collections:

**FoodLog Collection Updates:**
- `wastePercentage` - Calculated waste percentage
- `carbonImpact` - CO₂e impact in kg
- `emissionFactor` - Emission factor used for calculation
- `flaggedForReview` - Flag for high waste entries (>30%)
- `anomalyDetected` - Flag for anomaly detection
- `anomalySeverity` - Severity level (low/medium/high)
- `mealPeriod` - Meal period (breakfast/lunch/dinner)
- `specialEvent` - Special event marker
- `predictedQuantity` - Predicted production quantity
- `predictionAccuracy` - Accuracy of prediction

**New Collections:**
- `DemandPattern` - Recurring consumption patterns
- `WasteGoal` - Waste reduction goals and tracking
- `ESGReport` - ESG compliance reports
- `AuditLog` - Immutable audit trail
- `EmissionFactor` - Food-type-specific emission factors
- `BenchmarkData` - Industry benchmark data
- `CostParameters` - Economic calculation parameters

**Indexes Created:**
- FoodLog: kitchenId, mealPeriod, wastePercentage, anomalyDetected, flaggedForReview, foodType
- DemandPattern: kitchenId+dayOfWeek+mealPeriod, confidence, lastDetected
- WasteGoal: kitchenId+status, endDate, status+endDate
- ESGReport: reportId (unique), generatedAt, filters.region+period, status
- AuditLog: entityType+entityId+timestamp, userId+timestamp, timestamp, action+timestamp
- EmissionFactor: foodType+validFrom, isDefault, region+foodType
- BenchmarkData: institutionType+metric+validFrom, period+region
- CostParameters: institutionType+region+validFrom

## Creating New Migrations

1. Create a new file with naming convention: `XXX_description.js`
2. Export `up` and `down` functions:

```javascript
async function up() {
  const db = mongoose.connection.db;
  // Migration logic
}

async function down() {
  const db = mongoose.connection.db;
  // Rollback logic
}

module.exports = { up, down };
```

3. Test both up and down migrations before committing

## Notes

- Migrations run in alphabetical order
- Always test rollback functionality
- Backup database before running migrations in production
- Migrations are idempotent where possible
