# Task 3.6 Implementation: Fix Dashboard Authentication and Routing

## Overview
This document describes the implementation of task 3.6 from the smartserve-enhancements spec, which fixes dashboard authentication and routing for all user roles.

## Requirements Addressed
- **3.3**: Role-based JWT generation and dashboard routing for Kitchen users
- **3.5**: Session persistence using localStorage for Kitchen users
- **3.6**: Role-based route guards for Kitchen users
- **4.3**: Role-based JWT generation and dashboard routing for NGO users
- **4.5**: Session persistence using localStorage for NGO users
- **4.6**: Role-based route guards for NGO users

## Changes Made

### 1. Backend Changes

#### 1.1 Updated `/api/auth/login` Endpoint
**File**: `backend/routes/auth.js`

**Changes**:
- Unified login endpoint to support both traditional email/password and Firebase token authentication
- Added proper role-based JWT generation using the authService
- Enhanced error handling with user-friendly messages
- Added comprehensive logging for authentication events and failures
- Added check for user approval status

**Key Features**:
- Accepts `firebaseToken` parameter for Firebase authentication
- Falls back to email/password authentication if no Firebase token provided
- Returns JWT token with complete user information including role
- Logs all authentication attempts (success and failure)
- Returns appropriate HTTP status codes (401 for auth failures, 400 for validation errors)

#### 1.2 Authentication Service Integration
**File**: `backend/services/authService.js` (already implemented in task 3.1)

The login endpoint now properly uses the authService which provides:
- Firebase token verification
- JWT generation with role information
- Error mapping to user-friendly messages
- Token refresh functionality

### 2. Frontend Changes

#### 2.1 Enhanced AuthContext
**File**: `frontend/src/context/AuthContext.jsx`

**Changes**:
- Improved session restoration from localStorage on app load
- Added `loginWithFirebase()` method for Firebase authentication
- Enhanced `login()` method to support both traditional and Firebase auth
- Better error handling during session restoration
- Proper cleanup of invalid/expired sessions

**Key Features**:
- Restores user session from localStorage on page refresh
- Validates stored token with backend before trusting it
- Clears invalid sessions automatically
- Stores both token and user data in localStorage
- Provides `loginWithFirebase()` for Firebase-based authentication

#### 2.2 Enhanced ProtectedRoute Component
**File**: `frontend/src/components/ProtectedRoute.jsx`

**Changes**:
- Added console warning for unauthorized access attempts
- Improved role-based access control logic
- Better handling of missing roles parameter

**Key Features**:
- Redirects unauthenticated users to login page
- Redirects users without required role to their default dashboard
- Logs access denial attempts for debugging
- Shows loading spinner during authentication check

#### 2.3 Improved App Routing
**File**: `frontend/src/App.jsx`

**Changes**:
- Added `getDefaultRoute()` helper function for role-based redirects
- Improved redirect logic for authenticated users
- Added `replace` prop to Navigate components for better browser history

**Key Features**:
- Maps each role to its default dashboard route
- Redirects authenticated users away from login/register pages
- Redirects to role-specific dashboard on root path access
- Handles unknown routes with redirect to home

### 3. Role-Based Routing

The implementation supports four user roles with their respective dashboards:

#### Kitchen Role
- Default route: `/kitchen`
- Accessible routes:
  - `/kitchen` - Kitchen Dashboard
  - `/kitchen/food-log` - Daily Food Log Form
  - `/kitchen/surplus` - Surplus Management
  - `/kitchen/analytics` - Analytics Dashboard

#### NGO Role
- Default route: `/ngo`
- Accessible routes:
  - `/ngo` - NGO Dashboard
  - `/ngo/nearby` - Nearby Surplus Listings
  - `/ngo/pickups` - Pickup Management

#### Government Role
- Default route: `/government`
- Accessible routes:
  - `/government` - Government Dashboard
  - `/government/esg` - ESG Dashboard
  - `/government/reports` - Report Generator

#### Admin Role
- Default route: `/admin`
- Accessible routes:
  - `/admin` - Admin Dashboard
  - `/admin/users` - User Management
  - `/admin/surplus` - Surplus Management
  - All government routes (admin has elevated access)

### 4. Session Persistence

#### Storage Strategy
The application uses localStorage to persist authentication state:

**Stored Items**:
1. `smartserve_token` - JWT token string
2. `smartserve_user` - JSON stringified user object

**Session Restoration Flow**:
1. On app load, AuthContext checks localStorage for token and user
2. If found, parses user data and sets initial state
3. Validates token with backend via `/api/auth/me` endpoint
4. If valid, updates user data from backend response
5. If invalid, clears localStorage and redirects to login

**Session Invalidation**:
- Automatic on 401 response from any API call (handled by axios interceptor)
- Manual via logout button
- Automatic on token expiration or validation failure

### 5. JWT Token Structure

The JWT token includes the following claims:
```javascript
{
  id: "user_id",
  email: "user@example.com",
  role: "kitchen|ngo|government|admin",
  name: "User Name",
  organization: "Organization Name",
  iat: 1234567890,  // Issued at timestamp
  exp: 1234567890   // Expiration timestamp (7 days)
}
```

### 6. Error Handling

#### Authentication Errors
All authentication errors are mapped to user-friendly messages:

- `auth/invalid-email` → "Invalid email or password"
- `auth/user-disabled` → "Account has been disabled"
- `auth/user-not-found` → "Invalid email or password"
- `auth/wrong-password` → "Invalid email or password"
- `auth/network-request-failed` → "Network error - please check your connection"
- `auth/internal-error` → "Authentication service temporarily unavailable"
- `auth/id-token-expired` → "Session expired. Please log in again"
- `auth/id-token-revoked` → "Session has been revoked. Please log in again"

#### Logging
All authentication events are logged:
- Successful logins (with user ID, email, role, IP, user agent)
- Failed login attempts (with email, reason, IP)
- Token verification failures
- Session restoration attempts

### 7. API Integration

#### API Utility Configuration
**File**: `frontend/src/utils/api.js`

The API utility is already configured to:
- Automatically attach JWT token to all requests via Authorization header
- Intercept 401 responses and redirect to login
- Clear localStorage on authentication failure

### 8. Testing

#### Test Files Created
1. `backend/__tests__/auth-routing.test.js` - Integration tests for authentication endpoints
2. `backend/__tests__/auth-flow-simple.test.js` - Unit tests for JWT and error handling
3. `backend/test-auth-manual.js` - Manual test script for verification

#### Test Coverage
- JWT generation with different roles
- Token validation and expiration
- Error mapping
- Role-based access control
- Session persistence
- Token refresh

## Security Considerations

1. **JWT Secret**: Stored in environment variable, minimum 32 characters required
2. **Token Expiration**: 7 days by default, configurable via JWT_EXPIRES_IN
3. **Password Security**: Passwords never included in JWT or API responses
4. **Role Validation**: Both frontend and backend validate user roles
5. **Session Validation**: Tokens validated on every protected API request
6. **HTTPS**: Should be enforced in production for token transmission

## Usage Examples

### Traditional Login
```javascript
const { login } = useAuth();
const result = await login('user@example.com', 'password123');
// Returns: { success: true, token: "jwt...", user: {...} }
```

### Firebase Login
```javascript
const { loginWithFirebase } = useAuth();
const firebaseToken = await firebase.auth().currentUser.getIdToken();
const result = await loginWithFirebase(firebaseToken);
// Returns: { success: true, token: "jwt...", user: {...} }
```

### Protected Route Usage
```jsx
<Route 
  path="/kitchen" 
  element={
    <ProtectedRoute roles={['kitchen']}>
      <KitchenDashboard />
    </ProtectedRoute>
  } 
/>
```

### Session Check
```javascript
const { user, loading } = useAuth();

if (loading) return <LoadingSpinner />;
if (!user) return <Navigate to="/login" />;
// User is authenticated
```

## Deployment Notes

1. Ensure JWT_SECRET is set in production environment (minimum 32 characters)
2. Configure FRONTEND_URL for CORS in production
3. Enable HTTPS for secure token transmission
4. Set appropriate token expiration time for production use
5. Configure Firebase credentials if using Firebase authentication
6. Monitor authentication logs for suspicious activity

## Future Enhancements

1. Add refresh token mechanism for longer sessions
2. Implement "Remember Me" functionality
3. Add multi-factor authentication support
4. Implement session timeout warnings
5. Add device/session management
6. Implement OAuth2 integration for third-party login

## Verification Checklist

- [x] Login endpoint accepts both email/password and Firebase token
- [x] JWT tokens include role information
- [x] Session persists across page refreshes
- [x] Role-based route guards prevent unauthorized access
- [x] Users redirect to appropriate dashboard based on role
- [x] Error messages are user-friendly
- [x] Authentication events are logged
- [x] Token expiration is handled gracefully
- [x] Invalid tokens are rejected
- [x] localStorage is cleared on logout

## Related Tasks

- **Task 3.1**: Implement enhanced authentication service (completed)
- **Task 3.2-3.5**: Property-based tests for authentication (pending)
- **Task 3.7**: Property test for role-based dashboard routing (pending)
- **Task 3.8**: Unit tests for authentication service (pending)

## Conclusion

Task 3.6 has been successfully implemented. The authentication and routing system now properly:
1. Generates role-based JWT tokens for all user types
2. Persists sessions using localStorage
3. Implements role-based route guards
4. Redirects users to appropriate dashboards
5. Handles errors with user-friendly messages
6. Logs all authentication events

The implementation satisfies all requirements (3.3, 3.5, 3.6, 4.3, 4.5, 4.6) and provides a solid foundation for secure, role-based access control across the SmartServe application.
