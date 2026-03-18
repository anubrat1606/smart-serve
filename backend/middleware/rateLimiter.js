const logger = require('../services/loggerService');

/**
 * Rate Limiter Middleware
 * 
 * Implements sliding window rate limiting algorithm with in-memory storage.
 * Prevents API abuse and manages external service quotas.
 * 
 * Features:
 * - Sliding window algorithm for accurate rate limiting
 * - In-memory Map-based storage
 * - Per-user rate limiting
 * - 429 error responses with retry-after header
 * - Rate limit violation logging
 * 
 * Requirements: 6.6, 12.1, 12.2, 12.3, 12.5, 12.6
 */

// In-memory rate limit store
// Structure: Map<string, Array<number>>
// Key: "userId:endpoint"
// Value: Array of timestamps (milliseconds)
const rateLimitStore = new Map();

// Cleanup interval to prevent memory leaks
// Remove expired entries every 5 minutes
const CLEANUP_INTERVAL = 5 * 60 * 1000; // 5 minutes

// Start cleanup interval
setInterval(() => {
  const now = Date.now();
  let cleanedCount = 0;
  
  for (const [key, requests] of rateLimitStore.entries()) {
    // If all requests are older than 24 hours, remove the entry
    const hasRecentRequests = requests.some(timestamp => now - timestamp < 24 * 60 * 60 * 1000);
    
    if (!hasRecentRequests) {
      rateLimitStore.delete(key);
      cleanedCount++;
    }
  }
  
  if (cleanedCount > 0) {
    logger.debug('Rate limiter cleanup', {
      entriesRemoved: cleanedCount,
      remainingEntries: rateLimitStore.size
    });
  }
}, CLEANUP_INTERVAL);

/**
 * Rate limit configuration presets
 */
const rateLimitConfigs = {
  // Gemini API: 100 requests per hour per user
  gemini: {
    max: 100,
    windowMs: 60 * 60 * 1000, // 1 hour
    endpoint: 'gemini',
    message: 'Gemini API rate limit exceeded. Please try again later.'
  },
  
  // Google Maps API: 500 requests per day
  googleMaps: {
    max: 500,
    windowMs: 24 * 60 * 60 * 1000, // 24 hours
    endpoint: 'maps',
    message: 'Google Maps API rate limit exceeded. Please try again later.'
  },
  
  // General API: 1000 requests per 15 minutes
  general: {
    max: 1000,
    windowMs: 15 * 60 * 1000, // 15 minutes
    endpoint: 'api',
    message: 'Rate limit exceeded. Please try again later.'
  }
};

/**
 * Create a rate limiter middleware with specified options
 * 
 * @param {Object} options - Rate limit configuration
 * @param {number} options.max - Maximum number of requests allowed in the window
 * @param {number} options.windowMs - Time window in milliseconds
 * @param {string} options.endpoint - Endpoint identifier for logging
 * @param {string} options.message - Custom error message (optional)
 * @returns {Function} Express middleware function
 */
function createRateLimiter(options) {
  const { max, windowMs, endpoint, message } = options;
  
  return (req, res, next) => {
    // Skip rate limiting if user is not authenticated
    if (!req.user || !req.user.id) {
      logger.warn('Rate limiter: No authenticated user found', {
        path: req.path,
        method: req.method
      });
      return next();
    }
    
    const userId = req.user.id;
    const key = `${userId}:${endpoint}`;
    const now = Date.now();
    const windowStart = now - windowMs;
    
    // Get request history for this user and endpoint
    let requests = rateLimitStore.get(key) || [];
    
    // Remove old requests outside the sliding window
    requests = requests.filter(timestamp => timestamp > windowStart);
    
    // Check if limit is exceeded
    if (requests.length >= max) {
      // Calculate retry-after time (seconds until oldest request expires)
      const oldestRequest = requests[0];
      const retryAfter = Math.ceil((oldestRequest + windowMs - now) / 1000);
      
      // Log rate limit violation
      logger.warn('Rate limit exceeded', {
        userId,
        endpoint,
        limit: max,
        window: `${windowMs / 1000}s`,
        retryAfter: `${retryAfter}s`,
        path: req.path,
        method: req.method,
        userEmail: req.user.email,
        timestamp: new Date().toISOString()
      });
      
      // Return 429 Too Many Requests
      return res.status(429).json({
        success: false,
        message: message || 'Rate limit exceeded. Please try again later.',
        retryAfter,
        limit: max,
        window: windowMs / 1000
      }).set('Retry-After', retryAfter);
    }
    
    // Add current request timestamp
    requests.push(now);
    rateLimitStore.set(key, requests);
    
    // Add rate limit info to response headers
    res.set({
      'X-RateLimit-Limit': max,
      'X-RateLimit-Remaining': max - requests.length,
      'X-RateLimit-Reset': new Date(requests[0] + windowMs).toISOString()
    });
    
    next();
  };
}

/**
 * Pre-configured rate limiters for common use cases
 */
const rateLimiters = {
  // Gemini API rate limiter: 100 requests per hour
  gemini: createRateLimiter(rateLimitConfigs.gemini),
  
  // Google Maps API rate limiter: 500 requests per day
  googleMaps: createRateLimiter(rateLimitConfigs.googleMaps),
  
  // General API rate limiter: 1000 requests per 15 minutes
  general: createRateLimiter(rateLimitConfigs.general)
};

/**
 * Get current rate limit status for a user
 * Useful for debugging and monitoring
 * 
 * @param {string} userId - User ID
 * @param {string} endpoint - Endpoint identifier
 * @param {number} windowMs - Time window in milliseconds
 * @returns {Object} Rate limit status
 */
function getRateLimitStatus(userId, endpoint, windowMs) {
  const key = `${userId}:${endpoint}`;
  const now = Date.now();
  const windowStart = now - windowMs;
  
  let requests = rateLimitStore.get(key) || [];
  requests = requests.filter(timestamp => timestamp > windowStart);
  
  return {
    requestCount: requests.length,
    oldestRequest: requests[0] ? new Date(requests[0]).toISOString() : null,
    newestRequest: requests[requests.length - 1] ? new Date(requests[requests.length - 1]).toISOString() : null
  };
}

/**
 * Clear rate limit data for a specific user and endpoint
 * Useful for testing and admin operations
 * 
 * @param {string} userId - User ID
 * @param {string} endpoint - Endpoint identifier (optional, clears all if not provided)
 */
function clearRateLimit(userId, endpoint = null) {
  if (endpoint) {
    const key = `${userId}:${endpoint}`;
    rateLimitStore.delete(key);
    logger.info('Rate limit cleared', { userId, endpoint });
  } else {
    // Clear all entries for this user
    let clearedCount = 0;
    for (const key of rateLimitStore.keys()) {
      if (key.startsWith(`${userId}:`)) {
        rateLimitStore.delete(key);
        clearedCount++;
      }
    }
    logger.info('Rate limits cleared for user', { userId, clearedCount });
  }
}

/**
 * Get rate limiter statistics
 * Useful for monitoring and debugging
 * 
 * @returns {Object} Statistics about the rate limiter
 */
function getStats() {
  const stats = {
    totalKeys: rateLimitStore.size,
    memoryUsage: process.memoryUsage(),
    configs: {
      gemini: rateLimitConfigs.gemini,
      googleMaps: rateLimitConfigs.googleMaps,
      general: rateLimitConfigs.general
    }
  };
  
  return stats;
}

module.exports = {
  createRateLimiter,
  rateLimiters,
  rateLimitConfigs,
  getRateLimitStatus,
  clearRateLimit,
  getStats
};
