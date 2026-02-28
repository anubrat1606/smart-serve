# ESG API Endpoints

This document describes the ESG (Environmental, Social, Governance) API endpoints for the SmartServe platform.

## Overview

The ESG API provides endpoints for:
- Dashboard metrics aggregation
- Compliance report generation
- Report retrieval and export
- Data quality monitoring

All endpoints require authentication and are restricted to Government Users and Admins.

## Base URL

```
/api/esg
```

## Authentication

All endpoints require a valid JWT token in the Authorization header:

```
Authorization: Bearer <token>
```

## Caching

GET endpoints implement caching with a 30-minute TTL for performance optimization. Cache headers are included in responses:
- `X-Cache: HIT` - Response served from cache
- `X-Cache: MISS` - Response generated fresh
- `X-Cache-Age: <seconds>` - Age of cached response

## Endpoints

### 1. Get ESG Dashboard Metrics

Retrieve comprehensive ESG metrics with filtering support.

**Endpoint:** `GET /api/esg/dashboard`

**Access:** Government User, Admin

**Query Parameters:**
- `region` (optional) - Filter by region (e.g., "California")
- `institutionType` (optional) - Filter by institution type (e.g., "university")
- `startDate` (optional) - Start date in ISO format (e.g., "2024-01-01")
- `endDate` (optional) - End date in ISO format (e.g., "2024-12-31")

**Response:**
```json
{
  "success": true,
  "data": {
    "environmental": {
      "totalWasteReduced": 1234.56,
      "carbonEmissionsAvoided": 3123.45,
      "biogasEnergyGenerated": 617.28,
      "waterSaved": 1851840,
      "breakdown": [
        {
          "category": "rice",
          "value": 500.0,
          "unit": "kg",
          "co2e": 1265.0
        }
      ]
    },
    "social": {
      "mealsRedistributed": 3086,
      "peopleServed": 3086,
      "ngoPartnerships": 5,
      "communitiesReached": 3,
      "breakdown": [
        {
          "ngoId": "...",
          "ngoName": "Food Bank",
          "mealsProvided": 1500,
          "region": "California"
        }
      ]
    },
    "governance": {
      "complianceRate": 95.5,
      "auditCompletion": 98.2,
      "dataQualityScore": 92.3,
      "averageResponseTime": 0.5,
      "issuesResolved": 12
    },
    "trends": {
      "wasteReduction": 15.5,
      "carbonReduction": 18.2,
      "mealsIncrease": 22.3
    },
    "filters": {
      "region": "all",
      "institutionType": "all",
      "startDate": null,
      "endDate": null
    },
    "generatedAt": "2024-01-15T10:30:00.000Z"
  }
}
```

**Performance:** Dashboard loads within 2 seconds (Requirement 7.4)

---

### 2. Generate Compliance Report

Generate a new ESG compliance report for a specified period.

**Endpoint:** `POST /api/esg/reports/generate`

**Access:** Government User, Admin

**Request Body:**
```json
{
  "period": "monthly",
  "endDate": "2024-01-31",
  "filters": {
    "region": "California",
    "institutionType": "university"
  },
  "language": "en"
}
```

**Parameters:**
- `period` (required) - Report period: "monthly", "quarterly", or "annual"
- `endDate` (required) - End date of reporting period (ISO format)
- `filters` (optional) - Filtering options
  - `region` (optional) - Filter by region
  - `institutionType` (optional) - Filter by institution type
  - `kitchenIds` (optional) - Array of specific kitchen IDs
- `language` (optional) - Report language: "en", "es", or "fr" (default: "en")

**Response:**
```json
{
  "success": true,
  "data": {
    "reportId": "550e8400-e29b-41d4-a716-446655440000",
    "status": "completed",
    "generatedAt": "2024-01-15T10:30:00.000Z",
    "estimatedCompletion": "2024-01-15T10:30:00.000Z"
  }
}
```

**Requirements:**
- Report includes waste volumes, carbon impact, redistribution statistics, biogas metrics (Requirement 8.2)
- Report includes checksum for audit verification (Requirement 8.6)
- Report generated within 24 hours (Requirement 8.3)

---

### 3. Get Report Details

Retrieve details of a previously generated report.

**Endpoint:** `GET /api/esg/reports/:reportId`

**Access:** Government User, Admin

**URL Parameters:**
- `reportId` (required) - Unique report identifier (UUID)

**Response:**
```json
{
  "success": true,
  "data": {
    "reportId": "550e8400-e29b-41d4-a716-446655440000",
    "period": "monthly",
    "startDate": "2024-01-01T00:00:00.000Z",
    "endDate": "2024-01-31T23:59:59.999Z",
    "metrics": {
      "environmental": { ... },
      "social": { ... },
      "governance": { ... }
    },
    "generatedAt": "2024-01-15T10:30:00.000Z",
    "checksum": "a1b2c3d4e5f6...",
    "downloadUrl": null,
    "status": "completed",
    "language": "en",
    "filters": {
      "region": "California",
      "institutionType": "university",
      "kitchenIds": []
    }
  }
}
```

---

### 4. Export Report

Export a report in the specified format.

**Endpoint:** `GET /api/esg/reports/:reportId/export`

**Access:** Government User, Admin

**URL Parameters:**
- `reportId` (required) - Unique report identifier (UUID)

**Query Parameters:**
- `format` (optional) - Export format: "pdf", "csv", or "json" (default: "pdf")
- `language` (optional) - Report language: "en", "es", or "fr" (default: report's language)

**Response (JSON format):**
```json
{
  "success": true,
  "data": {
    "reportId": "550e8400-e29b-41d4-a716-446655440000",
    "period": "monthly",
    "startDate": "2024-01-01T00:00:00.000Z",
    "endDate": "2024-01-31T23:59:59.999Z",
    "metrics": { ... },
    "generatedAt": "2024-01-15T10:30:00.000Z",
    "checksum": "a1b2c3d4e5f6...",
    "language": "en",
    "filters": { ... }
  }
}
```

**Response (CSV format):**
Returns CSV file with Content-Type: text/csv and Content-Disposition header for download.

**Response (PDF format):**
```json
{
  "success": true,
  "data": {
    "downloadUrl": "https://...",
    "expiresAt": "2024-01-16T10:30:00.000Z"
  }
}
```

**Note:** PDF generation is not yet implemented. Use JSON or CSV format.

**Requirements:**
- Supports CSV and PDF export formats (Requirement 7.6)
- Multi-language support (Requirement 17.1)

---

### 5. Get Data Quality Metrics

Calculate and retrieve data quality metrics for food logs.

**Endpoint:** `GET /api/esg/data-quality`

**Access:** Government User, Admin

**Query Parameters:**
- `kitchenId` (optional) - Filter by specific kitchen ID
- `startDate` (optional) - Start date for analysis (ISO format)
- `endDate` (optional) - End date for analysis (ISO format)

**Response:**
```json
{
  "success": true,
  "data": {
    "score": 92.5,
    "completeness": 95.0,
    "timeliness": 88.5,
    "consistency": 94.0,
    "issues": [
      {
        "type": "completeness",
        "logId": "...",
        "message": "Missing fields: mealType",
        "severity": "medium"
      },
      {
        "type": "timeliness",
        "logId": "...",
        "message": "Log created 3 days after meal date",
        "severity": "low"
      },
      {
        "type": "consistency",
        "logId": "...",
        "message": "Leftover quantity exceeds cooked quantity",
        "severity": "high"
      }
    ],
    "totalRecords": 150,
    "totalIssues": 8
  }
}
```

**Data Quality Calculation:**
- **Completeness** (40% weight): Percentage of required fields filled
- **Timeliness** (30% weight): Percentage of on-time submissions
- **Consistency** (30% weight): Percentage of logically valid data

**Requirements:**
- Calculate data quality scores (Requirement 16.4)
- Alert when score falls below 85% (Requirement 16.5)

---

## Error Responses

All endpoints return consistent error responses:

```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error message"
}
```

**Common HTTP Status Codes:**
- `200` - Success
- `201` - Created (for report generation)
- `400` - Bad Request (invalid parameters)
- `401` - Unauthorized (missing or invalid token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found (report not found)
- `500` - Internal Server Error

---

## Performance Considerations

1. **Caching:** All GET endpoints use 30-minute cache TTL
2. **Dashboard Load Time:** Optimized to load within 2 seconds (Requirement 7.4)
3. **Large Datasets:** Endpoints handle millions of food log entries efficiently
4. **Pagination:** Consider implementing pagination for large result sets in future versions

---

## Future Enhancements

1. **Redis Integration:** Replace in-memory cache with Redis for distributed caching
2. **PDF Generation:** Implement PDF report generation service
3. **Scheduled Reports:** Automated report generation on schedule
4. **Email Delivery:** Send reports via email to government users
5. **API Rate Limiting:** Implement rate limiting for third-party API access
6. **Webhooks:** Real-time notifications for report completion

---

## Related Documentation

- [ESG Reporter Service](../services/esgReporter.js)
- [ESG Report Model](../models/ESGReport.js)
- [Requirements Document](../../.kiro/specs/ai-analytics-esg-reporting/requirements.md)
- [Design Document](../../.kiro/specs/ai-analytics-esg-reporting/design.md)
