const NodeCache = require('node-cache');
const crypto = require('crypto');

/**
 * CacheService - Wrapper around NodeCache for API response caching
 * 
 * Purpose: Cache external API responses to reduce costs and improve performance
 * 
 * Cache Strategy:
 * - Gemini API responses: 1 hour TTL (3600 seconds)
 * - Google Maps routes: 5 minutes TTL (300 seconds)
 * - ESG metrics: 15 minutes TTL (900 seconds)
 * 
 * Requirements: 6.7, 12.4
 */
class CacheService {
  constructor() {
    this.cache = new NodeCache({
      stdTTL: 3600, // 1 hour default TTL
      checkperiod: 600, // Check for expired keys every 10 minutes
      useClones: false // Don't clone objects for better performance
    });

    // TTL configurations for different services (in seconds)
    this.TTL = {
      GEMINI: 3600,      // 1 hour
      MAPS: 300,         // 5 minutes
      ESG: 900           // 15 minutes
    };
  }

  /**
   * Generate cache key from prefix and data using MD5 hash
   * @param {string} prefix - Cache key prefix (e.g., 'gemini', 'maps', 'esg')
   * @param {Object} data - Request data to hash
   * @returns {string} Cache key in format "prefix:hash"
   */
  generateKey(prefix, data) {
    const hash = crypto
      .createHash('md5')
      .update(JSON.stringify(data))
      .digest('hex');
    return `${prefix}:${hash}`;
  }

  /**
   * Get cached value by key
   * @param {string} key - Cache key
   * @returns {*} Cached value or undefined if not found
   */
  get(key) {
    return this.cache.get(key);
  }

  /**
   * Set cached value with optional TTL
   * @param {string} key - Cache key
   * @param {*} value - Value to cache
   * @param {number} ttl - Time to live in seconds (optional)
   * @returns {boolean} Success status
   */
  set(key, value, ttl) {
    return this.cache.set(key, value, ttl);
  }

  /**
   * Delete cached value by key
   * @param {string} key - Cache key
   * @returns {number} Number of deleted entries
   */
  del(key) {
    return this.cache.del(key);
  }

  /**
   * Clear all cached values
   */
  flush() {
    return this.cache.flushAll();
  }

  /**
   * Get cache statistics
   * @returns {Object} Cache statistics including hits, misses, keys, etc.
   */
  getStats() {
    return this.cache.getStats();
  }
}

// Export singleton instance
module.exports = new CacheService();
