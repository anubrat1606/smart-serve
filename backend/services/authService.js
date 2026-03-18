const admin = require('firebase-admin');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const logger = require('./loggerService');

/**
 * Authentication Service
 * 
 * Handles user authentication with Firebase and JWT token management.
 * Provides comprehensive error handling and logging for all authentication events.
 * 
 * Requirements: 3.1, 3.2, 4.1, 4.2, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7
 */

// Initialize Firebase Admin SDK
let firebaseInitialized = false;

function initializeFirebase() {
  if (firebaseInitialized) {
    return;
  }

  try {
    // Check if Firebase credentials are available
    if (!process.env.FIREBASE_PROJECT_ID || 
        !process.env.FIREBASE_CLIENT_EMAIL || 
        !process.env.FIREBASE_PRIVATE_KEY) {
      logger.warn('Firebase credentials not configured. Authentication service will have limited functionality.');
      return;
    }

    // Parse the private key (handle escaped newlines)
    const privateKey = process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n');

    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: privateKey,
      }),
      databaseURL: process.env.FIREBASE_DATABASE_URL,
    });

    firebaseInitialized = true;
    logger.info('Firebase Admin SDK initialized successfully');
  } catch (error) {
    logger.logError('Failed to initialize Firebase Admin SDK', {
      error: error.message,
      stack: error.stack,
    });
    throw new Error('Firebase initialization failed');
  }
}

// Initialize Firebase on module load
initializeFirebase();

/**
 * Map Firebase error codes to user-friendly messages
 * @param {Object} firebaseError - Firebase error object
 * @returns {string} User-friendly error message
 */
function mapAuthError(firebaseError) {
  const errorCode = firebaseError.code || firebaseError.errorInfo?.code;
  
  const errorMap = {
    // Invalid credentials
    'auth/invalid-credential': 'Invalid email or password',
    'auth/wrong-password': 'Invalid email or password',
    'auth/user-not-found': 'Invalid email or password',
    'auth/invalid-email': 'Invalid email or password',
    'auth/invalid-password': 'Invalid email or password',
    
    // Account status
    'auth/user-disabled': 'Account has been disabled',
    'auth/account-exists-with-different-credential': 'Account already exists with different credentials',
    
    // Token errors
    'auth/id-token-expired': 'Session expired. Please log in again',
    'auth/id-token-revoked': 'Session has been revoked. Please log in again',
    'auth/invalid-id-token': 'Invalid authentication token',
    'auth/argument-error': 'Invalid authentication token',
    
    // Network errors
    'auth/network-request-failed': 'Network error - please check your connection',
    'auth/timeout': 'Request timed out - please try again',
    
    // Service errors
    'auth/internal-error': 'Authentication service temporarily unavailable',
    'auth/too-many-requests': 'Too many attempts. Please try again later',
    
    // Other errors
    'auth/operation-not-allowed': 'This operation is not allowed',
    'auth/requires-recent-login': 'Please log in again to continue',
  };

  return errorMap[errorCode] || 'Authentication failed. Please try again';
}

/**
 * Verify Firebase token and generate JWT with user role
 * @param {string} firebaseToken - Firebase ID token from client
 * @returns {Promise<Object>} Object containing JWT token and user data
 * @throws {Error} If authentication fails
 */
async function authenticateUser(firebaseToken) {
  try {
    if (!firebaseInitialized) {
      throw new Error('Firebase not initialized');
    }

    // Verify Firebase token
    logger.debug('Verifying Firebase token');
    const decodedToken = await admin.auth().verifyIdToken(firebaseToken);
    
    const { email, uid } = decodedToken;
    logger.debug('Firebase token verified', { email, uid });

    // Query user from database
    const user = await User.findOne({ email }).select('+password');
    
    if (!user) {
      logger.logAuthFailure(email, 'User not found in database', { ip: 'N/A' });
      throw new Error('USER_NOT_FOUND');
    }

    // Check if user is approved
    if (!user.isApproved) {
      logger.logAuthFailure(email, 'User account not approved', { ip: 'N/A' });
      throw new Error('ACCOUNT_NOT_APPROVED');
    }

    // Generate JWT with role
    const jwtPayload = {
      id: user._id,
      email: user.email,
      role: user.role,
      name: user.name,
      organization: user.organization,
    };

    const token = jwt.sign(
      jwtPayload,
      process.env.JWT_SECRET,
      { expiresIn: '7d' } // Token expires in 7 days
    );

    // Log successful authentication
    logger.info('User authenticated successfully', {
      userId: user._id,
      email: user.email,
      role: user.role,
      timestamp: new Date().toISOString(),
    });

    // Return JWT and user data (exclude password)
    return {
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        organization: user.organization,
        phone: user.phone,
        address: user.address,
        location: user.location,
        capacity: user.capacity,
        isApproved: user.isApproved,
      },
    };
  } catch (error) {
    // Handle specific error cases
    if (error.message === 'USER_NOT_FOUND') {
      throw {
        code: 'auth/user-not-found',
        message: mapAuthError({ code: 'auth/user-not-found' }),
      };
    }

    if (error.message === 'ACCOUNT_NOT_APPROVED') {
      throw {
        code: 'auth/user-disabled',
        message: 'Account is pending approval',
      };
    }

    if (error.message === 'Firebase not initialized') {
      throw {
        code: 'auth/internal-error',
        message: mapAuthError({ code: 'auth/internal-error' }),
      };
    }

    // Log the error
    logger.logError('Authentication failed', {
      error: error.message,
      code: error.code,
      stack: error.stack,
    });

    // Map Firebase error to user-friendly message
    throw {
      code: error.code || 'auth/internal-error',
      message: mapAuthError(error),
    };
  }
}

/**
 * Verify JWT token and extract user context
 * @param {string} token - JWT token
 * @returns {Promise<Object>} Decoded token payload with user context
 * @throws {Error} If token is invalid or expired
 */
async function verifyJWT(token) {
  try {
    if (!token) {
      throw new Error('No token provided');
    }

    // Remove 'Bearer ' prefix if present
    const cleanToken = token.startsWith('Bearer ') ? token.slice(7) : token;

    // Verify and decode JWT
    const decoded = jwt.verify(cleanToken, process.env.JWT_SECRET);

    // Optionally verify user still exists and is approved
    const user = await User.findById(decoded.id);
    
    if (!user) {
      throw new Error('User not found');
    }

    if (!user.isApproved) {
      throw new Error('User account not approved');
    }

    logger.debug('JWT verified successfully', {
      userId: decoded.id,
      email: decoded.email,
      role: decoded.role,
    });

    return {
      success: true,
      user: {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role,
        name: decoded.name,
        organization: decoded.organization,
      },
    };
  } catch (error) {
    logger.warn('JWT verification failed', {
      error: error.message,
      tokenProvided: !!token,
    });

    if (error.name === 'TokenExpiredError') {
      throw {
        code: 'auth/id-token-expired',
        message: mapAuthError({ code: 'auth/id-token-expired' }),
      };
    }

    if (error.name === 'JsonWebTokenError') {
      throw {
        code: 'auth/invalid-id-token',
        message: mapAuthError({ code: 'auth/invalid-id-token' }),
      };
    }

    if (error.message === 'User not found' || error.message === 'User account not approved') {
      throw {
        code: 'auth/user-disabled',
        message: 'Account has been disabled',
      };
    }

    throw {
      code: 'auth/invalid-id-token',
      message: mapAuthError({ code: 'auth/invalid-id-token' }),
    };
  }
}

/**
 * Refresh JWT token for a user
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Object containing new JWT token
 * @throws {Error} If user not found or token generation fails
 */
async function refreshToken(userId) {
  try {
    // Find user by ID
    const user = await User.findById(userId);

    if (!user) {
      throw new Error('User not found');
    }

    if (!user.isApproved) {
      throw new Error('User account not approved');
    }

    // Generate new JWT
    const jwtPayload = {
      id: user._id,
      email: user.email,
      role: user.role,
      name: user.name,
      organization: user.organization,
    };

    const token = jwt.sign(
      jwtPayload,
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    logger.info('Token refreshed successfully', {
      userId: user._id,
      email: user.email,
      timestamp: new Date().toISOString(),
    });

    return {
      success: true,
      token,
    };
  } catch (error) {
    logger.logError('Token refresh failed', {
      userId,
      error: error.message,
      stack: error.stack,
    });

    throw {
      code: 'auth/internal-error',
      message: 'Failed to refresh token',
    };
  }
}

module.exports = {
  authenticateUser,
  verifyJWT,
  mapAuthError,
  refreshToken,
  initializeFirebase,
};
