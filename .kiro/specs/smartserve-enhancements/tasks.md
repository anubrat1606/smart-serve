# Implementation Plan: SmartServe Enhancements

## Overview

This implementation plan breaks down the SmartServe enhancements into actionable coding tasks across 8 phases. The plan follows an incremental approach where each task builds on previous work, with checkpoints to validate progress. Tasks are organized by priority and dependencies, ensuring critical infrastructure is established before feature implementation.

## Tasks

- [ ] 1. Phase 1: Foundation Setup
  - [x] 1.1 Implement environment validation system
    - Create `backend/utils/envValidator.js` with validation logic for required and optional environment variables
    - Add validation checks for JWT_SECRET length (minimum 32 characters) and MongoDB URI format
    - Integrate validator into server startup in `backend/server.js`
    - Update `.env.example` with all required and optional variables including new API keys
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5_
  
  - [ ]* 1.2 Write property test for environment validation
    - **Property 22: Environment Variable Validation**
    - **Validates: Requirements 14.1, 14.2, 14.3, 14.4, 14.5**
  
  - [x] 1.3 Implement comprehensive logging infrastructure
    - Install winston logging library (`npm install winston`)
    - Create `backend/services/loggerService.js` with winston configuration
    - Configure log levels (error, warn, info, debug), file transports with rotation, and Docker stdout logging
    - Add request logging middleware to capture method, path, status code, response time, and user context
    - Create logs directory structure
    - _Requirements: 15.1, 15.2, 15.3, 15.5_
  
  - [ ]* 1.4 Write property test for structured error logging
    - **Property 23: Structured Error Logging**
    - **Validates: Requirements 15.1**
  
  - [ ]* 1.5 Write property test for API request logging
    - **Property 24: API Request Logging**
    - **Validates: Requirements 15.2**
  
  - [ ]* 1.6 Write property test for authentication failure logging
    - **Property 25: Authentication Failure Logging**
    - **Validates: Requirements 15.3**
  
  - [x] 1.7 Clean up documentation files
    - Remove duplicate markdown files with "2" suffix from project root
    - Create comprehensive `docs/DOCKER.md` with setup instructions, environment configuration, and troubleshooting
    - Update main `README.md` with new features overview and quick start guide
    - Document all environment variables in `.env.example` with descriptions
    - _Requirements: 1.1, 1.2, 2.1, 2.2, 2.3_

- [ ] 2. Checkpoint - Foundation validation
  - Ensure all tests pass, verify environment validation works with missing variables, confirm logging outputs correctly. Ask the user if questions arise.


- [ ] 3. Phase 2: Authentication Fixes
  - [x] 3.1 Implement enhanced authentication service
    - Create `backend/services/authService.js` with Firebase token verification and JWT generation
    - Implement `authenticateUser()` function that verifies Firebase token and generates JWT with role
    - Implement `verifyJWT()` function for token validation and user context extraction
    - Implement `mapAuthError()` function with user-friendly error messages for all Firebase error codes
    - Add `refreshToken()` function for JWT renewal
    - Integrate logger service for all authentication events and failures
    - _Requirements: 3.1, 3.2, 4.1, 4.2, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7_
  
  - [ ]* 3.2 Write property test for authentication with role-based JWT generation
    - **Property 1: Authentication with Role-Based JWT Generation**
    - **Validates: Requirements 3.1, 3.2, 4.1, 4.2**
  
  - [ ]* 3.3 Write property test for authentication error messaging
    - **Property 3: Authentication Error Messaging**
    - **Validates: Requirements 3.4, 4.4, 10.1, 10.6, 10.7**
  
  - [ ]* 3.4 Write property test for session persistence round-trip
    - **Property 4: Session Persistence Round-Trip**
    - **Validates: Requirements 3.5, 4.5**
  
  - [ ]* 3.5 Write property test for role permission validation
    - **Property 5: Role Permission Validation**
    - **Validates: Requirements 3.6, 4.6**
  
  - [x] 3.6 Fix dashboard authentication and routing
    - Update `POST /api/auth/login` endpoint to use new authService
    - Implement role-based JWT generation in login response
    - Fix Kitchen Dashboard login flow in `frontend/src/pages/KitchenDashboard.jsx`
    - Fix NGO Dashboard login flow in `frontend/src/pages/NGODashboard.jsx`
    - Implement session persistence using localStorage for JWT storage
    - Add role-based route guards in `frontend/src/App.jsx`
    - Test authentication flow for all user roles (kitchen, ngo, government, admin)
    - _Requirements: 3.3, 3.5, 3.6, 4.3, 4.5, 4.6_
  
  - [ ]* 3.7 Write property test for role-based dashboard routing
    - **Property 2: Role-Based Dashboard Routing**
    - **Validates: Requirements 3.3, 4.3**
  
  - [ ]* 3.8 Write unit tests for authentication service
    - Test error mapping for all Firebase error codes
    - Test JWT generation with different roles
    - Test token expiration handling
    - Test invalid token scenarios

- [ ] 4. Checkpoint - Authentication validation
  - Ensure all authentication tests pass, verify login works for all roles, confirm error messages are user-friendly. Ask the user if questions arise.

- [ ] 5. Phase 3: External API Integration
  - [x] 5.1 Implement Gemini AI service
    - Install Google Generative AI SDK (`npm install @google/generative-ai`)
    - Create `backend/services/geminiService.js` with Gemini client initialization
    - Implement `generateWasteInsights()` function for kitchen waste reduction recommendations
    - Implement `generateESGRecommendations()` function for compliance suggestions
    - Implement `analyzeWastePatterns()` function for trend prediction
    - Implement `generateAnalyticsSummary()` function for dashboard insights
    - Add error handling with descriptive fallback messages
    - Configure model parameters (gemini-pro, maxTokens: 1024, temperature: 0.7)
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 9.1, 9.2, 9.3_
  
  - [ ]* 5.2 Write property test for external API request-response flow
    - **Property 9: External API Request-Response Flow**
    - **Validates: Requirements 6.3, 6.4, 9.2, 9.3, 15.4**
  
  - [ ]* 5.3 Write property test for external API error handling with fallback
    - **Property 10: External API Error Handling with Fallback**
    - **Validates: Requirements 6.5, 8.7**
  
  - [x] 5.4 Implement Google Maps service
    - Install Google Maps API client (`npm install @googlemaps/google-maps-services-js`)
    - Create `backend/services/mapsService.js` with Maps client initialization
    - Implement `calculateRoute()` function for origin to destination routing
    - Implement `getETA()` function for estimated arrival time calculation
    - Implement `geocodeAddress()` and `reverseGeocode()` functions
    - Implement `getDistanceMatrix()` for multiple location calculations
    - Add error handling with fallback to Leaflet/OpenStreetMap
    - Configure API parameters (units: metric, mode: driving)
    - _Requirements: 8.1, 8.2, 8.3, 8.5, 8.7_
  
  - [ ]* 5.5 Write property test for route and ETA calculation
    - **Property 18: Route and ETA Calculation**
    - **Validates: Requirements 8.3, 8.5**
  
  - [x] 5.6 Implement response caching service
    - Install node-cache (`npm install node-cache`)
    - Create `backend/services/cacheService.js` with NodeCache wrapper
    - Implement `generateKey()` function using MD5 hash of request data
    - Implement `get()`, `set()`, `del()`, and `flush()` methods
    - Configure TTL values: Gemini (1 hour), Maps (5 minutes), ESG (15 minutes)
    - Add cache statistics tracking with `getStats()` method
    - _Requirements: 6.7, 12.4_
  
  - [ ]* 5.7 Write property test for API response caching round-trip
    - **Property 11: API Response Caching Round-Trip**
    - **Validates: Requirements 6.7, 12.4**
  
  - [x] 5.8 Implement rate limiting middleware
    - Create `backend/middleware/rateLimiter.js` with sliding window algorithm
    - Implement in-memory rate limit store using Map
    - Configure rate limits: Gemini (100/hour), Google Maps (500/day), General API (1000/15min)
    - Implement 429 error response with retry-after header
    - Add rate limit violation logging
    - Apply middleware to protected routes
    - _Requirements: 6.6, 12.1, 12.2, 12.3, 12.5, 12.6_
  
  - [ ]* 5.9 Write property test for rate limiting enforcement
    - **Property 12: Rate Limiting Enforcement**
    - **Validates: Requirements 6.6, 12.1, 12.2, 12.3, 12.5, 12.6**
  
  - [x] 5.10 Create API usage logging model and service
    - Create `backend/models/APIUsageLog.js` schema with fields: userId, apiService, endpoint, responseStatus, responseTime, errorMessage, tokensUsed, timestamp
    - Add indexes for userId, apiService, and timestamp
    - Integrate logging into Gemini and Maps services
    - _Requirements: 15.4_

- [ ] 6. Checkpoint - External API integration validation
  - Ensure all API integration tests pass, verify caching works correctly, confirm rate limiting blocks excess requests. Ask the user if questions arise.


- [ ] 7. Phase 4: ESG Enhancements
  - [x] 7.1 Fix ESG dashboard data generation
    - Debug and fix MongoDB queries in `backend/routes/esgRoutes.js`
    - Verify Food_Log model queries return correct data
    - Fix empty state handling in ESG dashboard frontend
    - Add proper error handling for missing data scenarios
    - Test ESG dashboard with both real and empty data
    - _Requirements: 5.1, 5.6_
  
  - [x] 7.2 Implement ESG service with metric calculations
    - Create `backend/services/esgService.js` with metric calculation functions
    - Implement `calculateEnvironmentalMetrics()` with formulas: waste reduced, carbon emissions avoided (waste × emission factor), biogas energy (waste × conversion factor), water saved (waste × water footprint)
    - Implement `calculateSocialMetrics()` with: meals redistributed, people served, NGO partnerships, communities reached
    - Implement `calculateGovernanceMetrics()` with: compliance rate, audit completion, data quality score, average response time
    - Implement `generateESGReport()` function that aggregates all metrics
    - Add data filtering by region, institution type, and kitchen IDs
    - _Requirements: 5.2, 5.3, 5.4, 5.8_
  
  - [ ]* 7.3 Write property test for ESG metrics calculation
    - **Property 6: ESG Metrics Calculation**
    - **Validates: Requirements 5.2, 5.3, 5.4**
  
  - [ ]* 7.4 Write property test for ESG data filtering
    - **Property 7: ESG Data Filtering**
    - **Validates: Requirements 5.8**
  
  - [ ]* 7.5 Write property test for ESG error handling
    - **Property 8: ESG Error Handling**
    - **Validates: Requirements 5.6**
  
  - [x] 7.6 Extend ESG models with compliance features
    - Update `backend/models/ESGReport.js` schema to add compliance object with status, threshold, gaps, and trends fields
    - Add aiInsights object with recommendations, predictions, and generatedAt fields
    - Create indexes for compliance.status and generatedAt
    - _Requirements: 7.1, 7.2, 7.3_
  
  - [x] 7.7 Implement compliance gap detection and alerts
    - Add `checkCompliance()` function in esgService to compare metrics against thresholds (default 85%)
    - Implement `getComplianceTrends()` function to track compliance over time
    - Add `getComplianceRecommendations()` function integrating Gemini AI for suggestions
    - Implement compliance alert generation when rate falls below threshold
    - Create notification for compliance alerts
    - _Requirements: 7.1, 7.4_
  
  - [ ]* 7.8 Write property test for compliance gap detection
    - **Property 13: Compliance Gap Detection**
    - **Validates: Requirements 7.1**
  
  - [ ]* 7.9 Write property test for compliance threshold alerts
    - **Property 14: Compliance Threshold Alerts**
    - **Validates: Requirements 7.4**
  
  - [x] 7.10 Implement compliance target management
    - Create API endpoint `POST /api/esg/compliance/targets` for setting custom targets by region
    - Create API endpoint `GET /api/esg/compliance/targets` for retrieving targets
    - Store targets in database with region, targetRate, and period
    - _Requirements: 7.5_
  
  - [ ]* 7.11 Write property test for compliance target round-trip
    - **Property 15: Compliance Target Round-Trip**
    - **Validates: Requirements 7.5**
  
  - [x] 7.12 Implement report export functionality
    - Create API endpoint `GET /api/esg/export` with format parameter (pdf or csv)
    - Implement PDF generation using a library like pdfkit or puppeteer
    - Implement CSV generation with all essential data fields
    - Add report checksum for data integrity verification
    - Generate secure download URLs with expiration
    - _Requirements: 7.6_
  
  - [ ]* 7.13 Write property test for report export format preservation
    - **Property 16: Report Export Format Preservation**
    - **Validates: Requirements 7.6**
  
  - [ ] 7.14 Implement smart analytics dashboard
    - Create API endpoint `GET /api/analytics/kitchen/insights` for kitchen-specific analytics
    - Implement kitchen data aggregation for waste patterns
    - Integrate Gemini AI for waste reduction recommendations
    - Implement waste pattern prediction using historical data
    - Add optimal meal quantity suggestions based on patterns
    - Identify peak waste periods with mitigation strategies
    - Add caching for analytics results (30-minute TTL)
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_
  
  - [ ] 7.15 Update ESG dashboard frontend
    - Update `frontend/src/pages/GovernmentDashboard.jsx` to display compliance features
    - Add compliance status indicator (compliant, warning, non-compliant)
    - Display compliance gaps with severity levels
    - Show compliance trends chart
    - Add AI-powered recommendations section
    - Implement export buttons for PDF and CSV
    - Add custom target setting form
    - _Requirements: 7.1, 7.2, 7.3, 7.6_

- [ ] 8. Checkpoint - ESG features validation
  - Ensure all ESG tests pass, verify metrics calculate correctly, confirm compliance detection works, test report exports. Ask the user if questions arise.


- [ ] 9. Phase 5: Real-Time Tracking
  - [ ] 9.1 Create tracking session data model
    - Create `backend/models/TrackingSession.js` schema with fields: trackingId, pickupId, ngoUserId, kitchenUserId, kitchenLocation, ngoLocation, currentLocation, route, estimatedArrival, actualArrival, status, locationHistory, distanceTraveled, startedAt, completedAt
    - Add GeoJSON Point type for location fields
    - Create indexes for pickupId, status, and 2dsphere indexes for location fields
    - _Requirements: 8.3, 8.4, 8.5_
  
  - [ ] 9.2 Implement tracking service
    - Create `backend/services/trackingService.js` with tracking session management
    - Implement `startTracking()` function to create session, calculate initial route using Maps service, and store in database
    - Implement `updateLocation()` function to update current location and recalculate ETA
    - Implement `updateETA()` function using Google Maps API with current location
    - Implement `completeTracking()` function to finalize session and calculate total distance
    - Implement `getActiveTracking()` and `getTrackingHistory()` query functions
    - _Requirements: 8.3, 8.4, 8.5_
  
  - [ ] 9.3 Create tracking API endpoints
    - Create `POST /api/tracking/start` endpoint to initiate tracking session
    - Create `PUT /api/tracking/:trackingId/location` endpoint to update current location
    - Create `POST /api/tracking/:trackingId/complete` endpoint to end tracking
    - Create `GET /api/tracking/history/:pickupId` endpoint to retrieve tracking history
    - Add authentication middleware to all tracking endpoints
    - Add request validation for location coordinates
    - _Requirements: 8.3, 8.4, 8.5_
  
  - [ ] 9.4 Implement real-time tracking events with Socket.IO
    - Enhance Socket.IO server configuration in `backend/server.js`
    - Implement `join-pickup` and `leave-pickup` room management
    - Implement `update-location` event handler that updates database and broadcasts to room
    - Implement `tracking-started` event broadcast when session begins
    - Implement `location-update` event broadcast with current location and ETA
    - Implement `tracking-completed` event broadcast when session ends
    - Add authentication to Socket.IO connections using JWT
    - _Requirements: 8.4, 13.2, 13.3_
  
  - [ ]* 9.5 Write property test for real-time pickup status broadcasting
    - **Property 17: Real-Time Pickup Status Broadcasting**
    - **Validates: Requirements 8.4, 13.2, 13.3, 13.4**
  
  - [ ] 9.6 Implement frontend map integration
    - Install Google Maps React library (`npm install @react-google-maps/api`)
    - Create `frontend/src/components/TrackingMap.jsx` component with Google Maps
    - Implement route visualization with polyline
    - Add real-time location markers for kitchen and NGO
    - Display ETA on map interface
    - Implement fallback to Leaflet when Google Maps unavailable
    - Add Socket.IO event listeners for location updates
    - Update Kitchen and NGO dashboards to show tracking map
    - _Requirements: 8.1, 8.2, 8.6, 8.7_
  
  - [ ]* 9.7 Write unit tests for tracking service
    - Test tracking session creation
    - Test location update logic
    - Test ETA recalculation
    - Test session completion
    - Test error handling for invalid coordinates

- [ ] 10. Checkpoint - Real-time tracking validation
  - Ensure all tracking tests pass, verify real-time updates work with multiple clients, confirm map displays correctly. Ask the user if questions arise.

- [ ] 11. Phase 6: Notifications
  - [ ] 11.1 Extend notification model
    - Update `backend/models/Notification.js` schema to add priority field (low, medium, high, urgent)
    - Add expiresAt field with default 30 days
    - Add compliance_alert to notification type enum
    - Create TTL index on expiresAt for automatic deletion
    - _Requirements: 13.5, 13.6_
  
  - [ ] 11.2 Implement notification service
    - Create `backend/services/notificationService.js` with notification management
    - Implement `sendNotification()` function to create notification and emit Socket.IO event
    - Implement `broadcastNotification()` function for multiple users
    - Implement `getUserNotifications()` with pagination
    - Implement `markAsRead()` and `markAllAsRead()` functions
    - Implement `getUnreadCount()` function
    - Implement `deleteNotification()` function
    - _Requirements: 13.5, 13.6, 13.7_
  
  - [ ]* 11.3 Write property test for notification persistence round-trip
    - **Property 19: Notification Persistence Round-Trip**
    - **Validates: Requirements 13.6**
  
  - [ ]* 11.4 Write property test for notification read state update
    - **Property 20: Notification Read State Update**
    - **Validates: Requirements 13.7**
  
  - [ ] 11.5 Implement nearby NGO notification delivery
    - Add geospatial query in notification service to find NGOs within configurable radius
    - Implement `notifyNearbyNGOs()` function triggered on surplus listing creation
    - Use MongoDB 2dsphere index for location-based queries
    - Configure default radius (e.g., 10km) with environment variable
    - _Requirements: 13.1_
  
  - [ ]* 11.6 Write property test for nearby NGO notification delivery
    - **Property 21: Nearby NGO Notification Delivery**
    - **Validates: Requirements 13.1**
  
  - [ ] 11.7 Create notification API endpoints
    - Create `GET /api/notifications` endpoint with pagination and unreadOnly filter
    - Create `PUT /api/notifications/:id/read` endpoint to mark single notification as read
    - Create `PUT /api/notifications/read-all` endpoint to mark all as read
    - Create `DELETE /api/notifications/:id` endpoint to delete notification
    - Add authentication middleware to all notification endpoints
    - _Requirements: 13.6, 13.7_
  
  - [ ] 11.8 Implement real-time notification events
    - Implement `join-user` Socket.IO event to join user's notification room
    - Implement `new-notification` event broadcast when notification created
    - Implement `pickup-status-update` event for pickup state changes
    - Implement `compliance-alert` event for ESG compliance warnings
    - Update notification service to emit events on notification creation
    - _Requirements: 13.2, 13.3, 13.4, 13.5_
  
  - [ ] 11.9 Update frontend notification UI
    - Create `frontend/src/components/NotificationCenter.jsx` component
    - Add unread count badge to navigation bar
    - Implement notification list with pagination
    - Add mark as read functionality
    - Add real-time notification toast using react-hot-toast
    - Connect Socket.IO listeners for new notifications
    - Update all dashboards to include notification center
    - _Requirements: 13.5, 13.6, 13.7_

- [ ] 12. Checkpoint - Notifications validation
  - Ensure all notification tests pass, verify real-time delivery works, confirm nearby NGO detection is accurate. Ask the user if questions arise.


- [ ] 13. Phase 7: Demo Data & Testing
  - [ ] 13.1 Implement ESG demo data seeding
    - Create `backend/scripts/seedESGData.js` script to generate Food_Log records
    - Generate 90 days of historical data with varied meal types (breakfast, lunch, dinner)
    - Create realistic waste percentages (5-30% range)
    - Associate records with existing kitchen users
    - Implement configurable parameters: days (default 90), kitchenCount (default 5)
    - _Requirements: 11.1, 11.2, 11.3_
  
  - [ ] 13.2 Create seed API endpoints
    - Create `POST /api/seed/esg-demo` endpoint to trigger demo data generation
    - Create `DELETE /api/seed/clear-demo` endpoint to remove demo data
    - Add admin-only authentication middleware to seed endpoints
    - Return summary of created records in response
    - _Requirements: 11.1, 11.2_
  
  - [ ] 13.3 Set up property-based testing framework
    - Install fast-check library (`npm install --save-dev fast-check`)
    - Create `jest.config.js` with test environment configuration
    - Create `jest.setup.js` to configure fast-check globally (numRuns: 100, verbose: true)
    - Create `__tests__/properties/` directory structure
    - _Requirements: All property tests_
  
  - [ ] 13.4 Implement all property-based tests
    - Create `__tests__/properties/auth.property.test.js` with Properties 1, 2, 3, 4, 5
    - Create `__tests__/properties/esg.property.test.js` with Properties 6, 7, 8, 13, 14, 15, 16
    - Create `__tests__/properties/cache.property.test.js` with Property 11
    - Create `__tests__/properties/rateLimit.property.test.js` with Property 12
    - Create `__tests__/properties/api.property.test.js` with Properties 9, 10
    - Create `__tests__/properties/tracking.property.test.js` with Properties 17, 18
    - Create `__tests__/properties/notification.property.test.js` with Properties 19, 20, 21
    - Create `__tests__/properties/env.property.test.js` with Property 22
    - Create `__tests__/properties/logging.property.test.js` with Properties 23, 24, 25
    - Configure each test to run 100 iterations minimum
    - _Requirements: All requirements via properties_
  
  - [ ] 13.5 Write unit tests for all services
    - Create `__tests__/unit/authService.test.js` with error mapping and JWT generation tests
    - Create `__tests__/unit/geminiService.test.js` with API call and error handling tests
    - Create `__tests__/unit/mapsService.test.js` with route calculation and fallback tests
    - Create `__tests__/unit/esgService.test.js` with metric calculation tests
    - Create `__tests__/unit/trackingService.test.js` with session management tests
    - Create `__tests__/unit/notificationService.test.js` with notification delivery tests
    - Create `__tests__/unit/cacheService.test.js` with cache operations tests
    - Test edge cases: empty data, null values, boundary conditions
    - Test error conditions: network failures, invalid inputs, timeouts
    - _Requirements: All requirements via unit tests_
  
  - [ ] 13.6 Write integration tests for API endpoints
    - Create `__tests__/integration/auth.integration.test.js` for authentication endpoints
    - Create `__tests__/integration/esg.integration.test.js` for ESG dashboard endpoints
    - Create `__tests__/integration/tracking.integration.test.js` for tracking endpoints
    - Create `__tests__/integration/notification.integration.test.js` for notification endpoints
    - Create `__tests__/integration/analytics.integration.test.js` for analytics endpoints
    - Set up test database connection and cleanup
    - Seed test data before each test suite
    - Test full request/response cycles with real MongoDB
    - Mock external APIs (Gemini, Google Maps) in integration tests
    - _Requirements: All API endpoints_
  
  - [ ] 13.7 Verify test coverage
    - Run test suite with coverage reporting (`npm test -- --coverage`)
    - Ensure minimum 80% code coverage across all modules
    - Identify and test uncovered code paths
    - Generate coverage report for review
    - _Requirements: Testing quality assurance_

- [ ] 14. Checkpoint - Testing validation
  - Ensure all property tests pass with 100 iterations, verify unit tests cover edge cases, confirm integration tests work with real database. Ask the user if questions arise.

- [ ] 15. Phase 8: Deployment & Documentation
  - [ ] 15.1 Update Docker configuration
    - Update `docker-compose.yml` to include all new environment variables
    - Add health checks for backend service (`/api/health` endpoint)
    - Configure log volume mounting for persistent logs
    - Add MongoDB health check with mongosh ping command
    - Update frontend service with new environment variables (VITE_GOOGLE_MAPS_API_KEY)
    - Test Docker deployment locally
    - _Requirements: 2.1, 2.2, 14.1_
  
  - [ ] 15.2 Create health check endpoint
    - Implement `GET /api/health` endpoint in `backend/server.js`
    - Check MongoDB connection status
    - Check external API configuration status (Gemini, Google Maps)
    - Return uptime, timestamp, and service status
    - Return 503 status code if any critical service is unavailable
    - _Requirements: Deployment monitoring_
  
  - [ ] 15.3 Update Dockerfile for backend
    - Update `backend/Dockerfile` with production optimizations
    - Add logs directory creation
    - Configure health check command
    - Use multi-stage build for smaller image size
    - Set appropriate NODE_ENV to production
    - _Requirements: 2.1, 2.2_
  
  - [ ] 15.4 Complete comprehensive documentation
    - Create `docs/DOCKER.md` with setup instructions, environment configuration, troubleshooting, and common issues
    - Update `README.md` with new features overview, quick start guide, and architecture diagram
    - Create `docs/API.md` documenting all new endpoints with request/response examples
    - Create `docs/DEPLOYMENT.md` with deployment steps for local, Docker, and production environments
    - Create `docs/TROUBLESHOOTING.md` with common issues and solutions
    - Update `QUICK_START.md` with new setup steps
    - Document all environment variables in `.env.example` with descriptions and default values
    - _Requirements: 1.1, 1.2, 2.1, 2.2, 2.3_
  
  - [ ] 15.5 Prepare production deployment
    - Create production environment variable checklist
    - Document deployment steps for cloud platforms (Render, Railway, AWS)
    - Set up monitoring and alerting configuration
    - Create backup and restore procedures documentation
    - Document rollback procedures
    - _Requirements: Deployment readiness_
  
  - [ ] 15.6 Perform security audit
    - Review all authentication and authorization implementations
    - Verify API keys are not exposed in client code
    - Check CORS configuration for production
    - Verify input validation on all endpoints
    - Review error messages for information leakage
    - Test rate limiting effectiveness
    - Document security considerations
    - _Requirements: Security compliance_
  
  - [ ] 15.7 Final integration and wiring
    - Verify all components are properly integrated
    - Test end-to-end user flows: authentication, surplus listing, pickup tracking, ESG reporting
    - Verify Socket.IO events work across all features
    - Test with demo data to ensure realistic scenarios work
    - Verify error handling works across all layers
    - Test fallback mechanisms (Leaflet maps, cached data)
    - _Requirements: All requirements integration_

- [ ] 16. Final checkpoint - Production readiness
  - Ensure all tests pass, verify Docker deployment works, confirm documentation is complete, validate security measures. Ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional property-based and unit tests that can be skipped for faster MVP delivery
- Each task references specific requirements for traceability (see requirements.md)
- Checkpoints ensure incremental validation and provide opportunities for user feedback
- Property tests validate universal correctness properties across all inputs
- Unit tests validate specific examples, edge cases, and error conditions
- Integration tests verify end-to-end functionality with real database and mocked external APIs
- The implementation follows an 8-phase approach: Foundation → Auth → APIs → ESG → Tracking → Notifications → Testing → Deployment
- External API integrations (Gemini, Google Maps) include fallback mechanisms and aggressive caching
- Real-time features use Socket.IO with proper authentication and room management
- All new features include comprehensive error handling and logging
- Demo data seeding enables immediate testing of ESG features without waiting for real data accumulation

