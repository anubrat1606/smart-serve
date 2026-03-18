# Authentication Service Documentation

## Overview

The Authentication Service (`authService.js`) provides comprehensive user authentication using Firebase Admin SDK and JWT token management. It handles Firebase token verification, JWT generation with role-based access, error mapping, and token refresh functionality.

## Features

- **Firebase Integration**: Verifies Firebase ID tokens from client applications
- **JWT Token Management**: Generates and verifies JWT tokens with user roles
- **Error Handling**: Maps Firebase errors to user-friendly messages
- **Token Refresh**: Allows users to refresh their JWT tokens
- **Comprehensive Logging**: Logs all authentication events and failures
- **Role-Based Access**: Includes user role in JWT for authorization

## Requirements Addressed

- **3.1, 4.1**: Firebase token verification and JWT generation
- **3.2, 4.2**: JWT tokens include user role (kitchen, ngo, government, admin)
- **10.1**: User-friendly error messages for all Firebase error codes
- **10.2-10.5**: Specific error messages for common scenarios
- **10.6**: Backend logging of all authentication errors
- **10.7**: No sensitive error details exposed to frontend

## API Functions

### `authenticateUser(firebaseToken)`

Verifies a Firebase ID token and generates a JWT with user role.

**Parameters:**
- `firebaseToken` (string): Firebase ID token from client

**Returns:**
```javascript
{
  success: true,
  token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  user: {
    id: "507f1f77bcf86cd799439011",
    name: "John Doe",
    email: "john@example.com",
    role: "kitchen",
    organization: "City Kitchen",
    phone: "+1234567890",
    address: { ... },
    location: { ... },
    capacity: 100,
    isApproved: true
  }
}
```

**Throws:**
```javascript
{
  code: "auth/invalid-credential",
  message: "Invalid email or password"
}
```

**Example Usage:**
```javascript
const authService = require('./services/authService');

// In your route handler
router.post('/firebase-login', async (req, res) => {
  try {
    const { firebaseToken } = req.body;
    const result = await authService.authenticateUser(firebaseToken);
    res.json(result);
  } catch (error) {
    res.status(401).json({ 
      success: false, 
      message: error.message,
      code: error.code 
    });
  }
});
```

---

### `verifyJWT(token)`

Validates a JWT token and extracts user context.

**Parameters:**
- `token` (string): JWT token (with or without "Bearer " prefix)

**Returns:**
```javascript
{
  success: true,
  user: {
    id: "507f1f77bcf86cd799439011",
    email: "john@example.com",
    role: "kitchen",
    name: "John Doe",
    organization: "City Kitchen"
  }
}
```

**Throws:**
```javascript
{
  code: "auth/id-token-expired",
  message: "Session expired. Please log in again"
}
```

**Example Usage:**
```javascript
// In middleware
const protect = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    const result = await authService.verifyJWT(token);
    req.user = await User.findById(result.user.id);
    next();
  } catch (error) {
    res.status(401).json({ 
      success: false, 
      message: error.message 
    });
  }
};
```

---

### `mapAuthError(firebaseError)`

Maps Firebase error codes to user-friendly messages.

**Parameters:**
- `firebaseError` (Object): Firebase error object with `code` or `errorInfo.code`

**Returns:**
- (string): User-friendly error message

**Error Mappings:**

| Firebase Error Code | User-Friendly Message |
|---------------------|----------------------|
| `auth/invalid-credential` | Invalid email or password |
| `auth/wrong-password` | Invalid email or password |
| `auth/user-not-found` | Invalid email or password |
| `auth/user-disabled` | Account has been disabled |
| `auth/id-token-expired` | Session expired. Please log in again |
| `auth/network-request-failed` | Network error - please check your connection |
| `auth/internal-error` | Authentication service temporarily unavailable |
| `auth/too-many-requests` | Too many attempts. Please try again later |

**Example Usage:**
```javascript
try {
  await admin.auth().verifyIdToken(token);
} catch (error) {
  const userMessage = authService.mapAuthError(error);
  console.log(userMessage); // "Invalid email or password"
}
```

---

### `refreshToken(userId)`

Generates a new JWT token for a user.

**Parameters:**
- `userId` (string): MongoDB ObjectId of the user

**Returns:**
```javascript
{
  success: true,
  token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Throws:**
```javascript
{
  code: "auth/internal-error",
  message: "Failed to refresh token"
}
```

**Example Usage:**
```javascript
router.post('/refresh-token', protect, async (req, res) => {
  try {
    const result = await authService.refreshToken(req.user._id);
    res.json(result);
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});
```

---

## Environment Variables

The authentication service requires the following environment variables:

### Required
```bash
# JWT Configuration
JWT_SECRET=your-secure-jwt-secret-minimum-32-characters-long

# Firebase Admin SDK
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project-id.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_KEY_HERE\n-----END PRIVATE KEY-----\n"
```

### Optional
```bash
# Firebase Realtime Database (if using)
FIREBASE_DATABASE_URL=https://your-project-id-default-rtdb.firebaseio.com
```

## Setup Instructions

### 1. Install Dependencies

```bash
npm install firebase-admin jsonwebtoken
```

### 2. Configure Firebase

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project
3. Navigate to **Project Settings** > **Service Accounts**
4. Click **Generate New Private Key**
5. Save the JSON file securely
6. Extract the following values:
   - `project_id` → `FIREBASE_PROJECT_ID`
   - `client_email` → `FIREBASE_CLIENT_EMAIL`
   - `private_key` → `FIREBASE_PRIVATE_KEY`

### 3. Update .env File

```bash
# Copy the values from the service account JSON
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project-id.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY_HERE\n-----END PRIVATE KEY-----\n"
```

**Important:** Keep the quotes and `\n` characters in the private key!

### 4. Test the Service

```javascript
const authService = require('./services/authService');

// Test error mapping
console.log(authService.mapAuthError({ code: 'auth/invalid-credential' }));
// Output: "Invalid email or password"
```

## Integration with Routes

### Firebase Login Endpoint

```javascript
const authService = require('../services/authService');
const logger = require('../services/loggerService');

router.post('/firebase-login', async (req, res) => {
  try {
    const { firebaseToken } = req.body;

    if (!firebaseToken) {
      return res.status(400).json({ 
        success: false, 
        message: 'Please provide Firebase token' 
      });
    }

    const result = await authService.authenticateUser(firebaseToken);

    logger.info('Firebase authentication successful', {
      userId: result.user.id,
      email: result.user.email,
      role: result.user.role,
    });

    res.json(result);
  } catch (error) {
    logger.logAuthFailure(
      req.body.email || 'N/A',
      error.message,
      req
    );

    res.status(401).json({ 
      success: false, 
      message: error.message,
      code: error.code,
    });
  }
});
```

### Protected Middleware

```javascript
const authService = require('../services/authService');

const protect = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: 'Not authorized — no token' 
      });
    }

    const result = await authService.verifyJWT(token);
    req.user = await User.findById(result.user.id);

    if (!req.user) {
      return res.status(401).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    next();
  } catch (error) {
    res.status(401).json({ 
      success: false, 
      message: error.message,
      code: error.code,
    });
  }
};
```

## Frontend Integration

### Firebase Authentication Flow

```javascript
// 1. User logs in with Firebase on frontend
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from './firebase';

const loginWithFirebase = async (email, password) => {
  try {
    // Authenticate with Firebase
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    
    // Get Firebase ID token
    const firebaseToken = await userCredential.user.getIdToken();
    
    // Send to backend for JWT generation
    const response = await fetch('/api/auth/firebase-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ firebaseToken }),
    });
    
    const data = await response.json();
    
    if (data.success) {
      // Store JWT in localStorage
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      
      // Redirect based on role
      if (data.user.role === 'kitchen') {
        navigate('/kitchen/dashboard');
      } else if (data.user.role === 'ngo') {
        navigate('/ngo/dashboard');
      }
    }
  } catch (error) {
    console.error('Login failed:', error.message);
  }
};
```

### Making Authenticated Requests

```javascript
const makeAuthenticatedRequest = async (url, options = {}) => {
  const token = localStorage.getItem('token');
  
  const response = await fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });
  
  if (response.status === 401) {
    // Token expired, redirect to login
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  }
  
  return response.json();
};
```

## Security Considerations

1. **JWT Secret**: Use a strong, random secret (minimum 32 characters)
   ```bash
   openssl rand -base64 32
   ```

2. **Token Expiration**: Tokens expire after 7 days by default

3. **HTTPS Only**: Always use HTTPS in production

4. **Private Key Security**: Never commit Firebase private key to version control

5. **Error Messages**: User-friendly messages don't expose sensitive details

6. **Logging**: All authentication failures are logged for security monitoring

## Troubleshooting

### Firebase Not Initialized

**Error:** `Firebase not initialized`

**Solution:** Check that all Firebase environment variables are set correctly:
```bash
echo $FIREBASE_PROJECT_ID
echo $FIREBASE_CLIENT_EMAIL
echo $FIREBASE_PRIVATE_KEY
```

### Invalid Private Key

**Error:** `Failed to initialize Firebase Admin SDK`

**Solution:** Ensure the private key has proper newline characters:
```bash
# Correct format
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_KEY\n-----END PRIVATE KEY-----\n"
```

### Token Verification Failed

**Error:** `auth/invalid-id-token`

**Solution:** 
- Check that JWT_SECRET matches between token generation and verification
- Ensure token hasn't expired
- Verify token is being sent with "Bearer " prefix

## Testing

### Unit Tests

```javascript
const authService = require('../services/authService');

describe('Authentication Service', () => {
  test('should map Firebase errors correctly', () => {
    expect(authService.mapAuthError({ code: 'auth/invalid-credential' }))
      .toBe('Invalid email or password');
  });

  test('should reject invalid JWT', async () => {
    await expect(authService.verifyJWT('invalid-token'))
      .rejects.toMatchObject({ code: 'auth/invalid-id-token' });
  });
});
```

## Logging

All authentication events are logged using the logger service:

- **Successful authentication**: Info level
- **Authentication failures**: Warn level
- **Service errors**: Error level with stack trace

Example log entry:
```json
{
  "timestamp": "2024-01-15T10:30:00.000Z",
  "level": "info",
  "message": "User authenticated successfully",
  "userId": "507f1f77bcf86cd799439011",
  "email": "john@example.com",
  "role": "kitchen"
}
```

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review Firebase Admin SDK documentation
3. Check application logs in `backend/logs/`
4. Verify environment variables are set correctly
