const logger = require('../services/loggerService');

/**
 * Request Logging Middleware
 * 
 * Logs all API requests with:
 * - HTTP method
 * - Request path
 * - Status code
 * - Response time
 * - User context (if authenticated)
 * 
 * Requirements: 15.2
 */

function requestLogger(req, res, next) {
  const startTime = Date.now();

  // Capture the original res.json to log after response is sent
  const originalJson = res.json.bind(res);
  
  res.json = function(body) {
    const responseTime = Date.now() - startTime;
    
    // Log the request
    logger.logRequest(req, res, responseTime);
    
    // Call the original json method
    return originalJson(body);
  };

  // Also capture res.send for non-JSON responses
  const originalSend = res.send.bind(res);
  
  res.send = function(body) {
    const responseTime = Date.now() - startTime;
    
    // Log the request
    logger.logRequest(req, res, responseTime);
    
    // Call the original send method
    return originalSend(body);
  };

  next();
}

module.exports = requestLogger;
