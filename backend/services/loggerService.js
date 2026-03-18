const winston = require('winston');
const path = require('path');

/**
 * Logger Service
 * 
 * Provides comprehensive logging infrastructure with:
 * - Multiple log levels (error, warn, info, debug)
 * - File transports with rotation
 * - Docker stdout logging support
 * - Structured JSON logging
 * 
 * Requirements: 15.1, 15.2, 15.3, 15.5
 */

// Define log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// Console format for development
const consoleFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.colorize(),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    let msg = `${timestamp} [${level}]: ${message}`;
    if (Object.keys(meta).length > 0) {
      msg += ` ${JSON.stringify(meta)}`;
    }
    return msg;
  })
);

// Create transports array
const transports = [];

// Check if running in Docker environment
const isDockerEnv = process.env.DOCKER_ENV === 'true';

if (isDockerEnv) {
  // Docker environment: output to stdout only
  transports.push(
    new winston.transports.Console({
      format: logFormat
    })
  );
} else {
  // Non-Docker environment: file and console logging
  transports.push(
    // Error logs - separate file for errors only
    new winston.transports.File({
      filename: path.join(__dirname, '../logs/error.log'),
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
      format: logFormat
    }),
    // Combined logs - all log levels
    new winston.transports.File({
      filename: path.join(__dirname, '../logs/combined.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5,
      format: logFormat
    }),
    // Console output for development
    new winston.transports.Console({
      format: consoleFormat
    })
  );
}

// Create the logger instance
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: logFormat,
  transports,
  exitOnError: false
});

/**
 * Log an error with full context
 * @param {string} message - Error message
 * @param {Object} meta - Additional metadata (error object, user context, etc.)
 */
logger.logError = function(message, meta = {}) {
  this.error(message, {
    timestamp: new Date().toISOString(),
    ...meta
  });
};

/**
 * Log an API request
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {number} responseTime - Response time in milliseconds
 */
logger.logRequest = function(req, res, responseTime) {
  this.info('API Request', {
    method: req.method,
    path: req.path,
    statusCode: res.statusCode,
    responseTime: `${responseTime}ms`,
    userId: req.user?.id || 'anonymous',
    userEmail: req.user?.email || 'N/A',
    ip: req.ip || req.connection.remoteAddress,
    userAgent: req.get('user-agent') || 'N/A',
    timestamp: new Date().toISOString()
  });
};

/**
 * Log an authentication failure
 * @param {string} email - Attempted email
 * @param {string} reason - Failure reason
 * @param {Object} req - Express request object
 */
logger.logAuthFailure = function(email, reason, req) {
  this.warn('Authentication Failure', {
    email,
    reason,
    ip: req.ip || req.connection.remoteAddress,
    userAgent: req.get('user-agent') || 'N/A',
    timestamp: new Date().toISOString()
  });
};

/**
 * Log an external API call
 * @param {string} service - API service name (gemini, google_maps)
 * @param {string} endpoint - API endpoint
 * @param {Object} requestData - Request data (sanitized)
 * @param {Object} responseData - Response data (sanitized)
 * @param {number} responseTime - Response time in milliseconds
 * @param {string} status - success or error
 * @param {string} userId - User ID (optional)
 * @param {number} tokensUsed - Tokens used for Gemini API (optional)
 */
logger.logExternalAPI = function(service, endpoint, requestData, responseData, responseTime, status = 'success', userId = null, tokensUsed = null) {
  // Log to file/console
  this.info('External API Call', {
    service,
    endpoint,
    requestData,
    responseData,
    responseTime: `${responseTime}ms`,
    status,
    userId,
    tokensUsed,
    timestamp: new Date().toISOString()
  });
  
  // Also save to database asynchronously (don't block on database errors)
  if (userId) {
    this.saveAPIUsageLog(service, endpoint, requestData, responseData, responseTime, status, userId, tokensUsed)
      .catch(err => {
        this.error('Failed to save API usage log to database', {
          error: err.message,
          service,
          endpoint
        });
      });
  }
};

/**
 * Save API usage log to database
 * @param {string} service - API service name
 * @param {string} endpoint - API endpoint
 * @param {Object} requestData - Request data
 * @param {Object} responseData - Response data
 * @param {number} responseTime - Response time in milliseconds
 * @param {string} status - success, error, or rate_limited
 * @param {string} userId - User ID
 * @param {number} tokensUsed - Tokens used (optional)
 * @returns {Promise<void>}
 */
logger.saveAPIUsageLog = async function(service, endpoint, requestData, responseData, responseTime, status, userId, tokensUsed) {
  try {
    // Lazy load the model to avoid circular dependencies
    const APIUsageLog = require('../models/APIUsageLog');
    
    // Sanitize request/response data to avoid storing sensitive information
    const sanitizedRequestData = sanitizeData(requestData);
    const sanitizedResponseData = sanitizeData(responseData);
    
    // Extract error message if status is error
    const errorMessage = status === 'error' ? (responseData?.error || 'Unknown error') : null;
    
    await APIUsageLog.create({
      userId,
      apiService: service,
      endpoint,
      requestData: sanitizedRequestData,
      responseStatus: status,
      responseTime,
      errorMessage,
      tokensUsed,
      timestamp: new Date()
    });
  } catch (error) {
    // Don't throw - just log the error to avoid breaking the main flow
    this.error('Database error while saving API usage log', {
      error: error.message,
      service,
      endpoint
    });
  }
};

/**
 * Sanitize data to remove sensitive information
 * @param {Object} data - Data to sanitize
 * @returns {Object} - Sanitized data
 */
function sanitizeData(data) {
  if (!data || typeof data !== 'object') {
    return data;
  }
  
  const sanitized = { ...data };
  
  // Remove sensitive fields
  const sensitiveFields = ['password', 'token', 'apiKey', 'secret', 'authorization'];
  sensitiveFields.forEach(field => {
    if (sanitized[field]) {
      sanitized[field] = '[REDACTED]';
    }
  });
  
  // Limit size of large objects to prevent database bloat
  const maxStringLength = 1000;
  Object.keys(sanitized).forEach(key => {
    if (typeof sanitized[key] === 'string' && sanitized[key].length > maxStringLength) {
      sanitized[key] = sanitized[key].substring(0, maxStringLength) + '... [truncated]';
    }
  });
  
  return sanitized;
}

module.exports = logger;
