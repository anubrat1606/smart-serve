/**
 * Cache Middleware
 * Simple in-memory cache implementation
 * 
 * NOTE: This is a placeholder implementation using in-memory storage.
 * In production, this should be replaced with Redis for distributed caching.
 * 
 * To implement Redis caching:
 * 1. Install redis: npm install redis
 * 2. Replace the cache Map with Redis client
 * 3. Update get/set methods to use Redis commands
 */

// In-memory cache store (replace with Redis in production)
const cache = new Map();

/**
 * Cache middleware factory
 * Creates a middleware that caches responses for a specified TTL
 * 
 * @param {number} ttl - Time to live in seconds (default: 1800 = 30 minutes)
 * @returns {Function} Express middleware function
 */
function cacheMiddleware(ttl = 1800) {
    return async (req, res, next) => {
        // Only cache GET requests
        if (req.method !== 'GET') {
            return next();
        }

        // Generate cache key from URL and query parameters
        const cacheKey = generateCacheKey(req);

        // Check if cached response exists
        const cachedResponse = cache.get(cacheKey);
        
        if (cachedResponse) {
            const { data, timestamp } = cachedResponse;
            const age = (Date.now() - timestamp) / 1000; // age in seconds

            // Check if cache is still valid
            if (age < ttl) {
                // Add cache headers
                res.setHeader('X-Cache', 'HIT');
                res.setHeader('X-Cache-Age', Math.round(age));
                
                return res.json(data);
            } else {
                // Cache expired, remove it
                cache.delete(cacheKey);
            }
        }

        // Cache miss - intercept response
        res.setHeader('X-Cache', 'MISS');

        // Store original json method
        const originalJson = res.json.bind(res);

        // Override json method to cache the response
        res.json = function(data) {
            // Only cache successful responses
            if (res.statusCode >= 200 && res.statusCode < 300) {
                cache.set(cacheKey, {
                    data,
                    timestamp: Date.now()
                });

                // Schedule cache cleanup
                setTimeout(() => {
                    cache.delete(cacheKey);
                }, ttl * 1000);
            }

            // Call original json method
            return originalJson(data);
        };

        next();
    };
}

/**
 * Generate cache key from request
 * @param {Object} req - Express request object
 * @returns {string} Cache key
 */
function generateCacheKey(req) {
    const url = req.originalUrl || req.url;
    const userId = req.user?._id?.toString() || 'anonymous';
    
    // Include user ID in cache key for user-specific data
    return `${userId}:${url}`;
}

/**
 * Clear cache for specific pattern
 * @param {string} pattern - Pattern to match cache keys (supports wildcards)
 */
function clearCache(pattern = '*') {
    if (pattern === '*') {
        // Clear all cache
        cache.clear();
        return;
    }

    // Clear matching keys
    const regex = new RegExp(pattern.replace(/\*/g, '.*'));
    for (const key of cache.keys()) {
        if (regex.test(key)) {
            cache.delete(key);
        }
    }
}

/**
 * Get cache statistics
 * @returns {Object} Cache stats
 */
function getCacheStats() {
    return {
        size: cache.size,
        keys: Array.from(cache.keys())
    };
}

module.exports = {
    cacheMiddleware,
    clearCache,
    getCacheStats
};
