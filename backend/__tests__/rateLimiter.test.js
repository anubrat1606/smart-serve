const { createRateLimiter, rateLimiters, getRateLimitStatus, clearRateLimit, getStats } = require('../middleware/rateLimiter');

describe('Rate Limiter Middleware', () => {
  let mockReq, mockRes, mockNext;

  beforeEach(() => {
    // Clear all rate limits before each test
    const stats = getStats();
    // Mock request object
    mockReq = {
      user: {
        id: 'test-user-123',
        email: 'test@example.com'
      },
      path: '/api/test',
      method: 'GET'
    };

    // Mock response object
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis()
    };

    // Mock next function
    mockNext = jest.fn();
  });

  afterEach(() => {
    // Clean up after each test
    clearRateLimit('test-user-123');
  });

  describe('Basic Rate Limiting', () => {
    it('should allow requests within the limit', () => {
      const limiter = createRateLimiter({
        max: 5,
        windowMs: 60000, // 1 minute
        endpoint: 'test',
        message: 'Test rate limit exceeded'
      });

      // Make 5 requests (all should pass)
      for (let i = 0; i < 5; i++) {
        limiter(mockReq, mockRes, mockNext);
      }

      expect(mockNext).toHaveBeenCalledTimes(5);
      expect(mockRes.status).not.toHaveBeenCalled();
    });

    it('should block requests exceeding the limit', () => {
      const limiter = createRateLimiter({
        max: 3,
        windowMs: 60000,
        endpoint: 'test',
        message: 'Test rate limit exceeded'
      });

      // Make 4 requests (4th should be blocked)
      for (let i = 0; i < 4; i++) {
        limiter(mockReq, mockRes, mockNext);
      }

      expect(mockNext).toHaveBeenCalledTimes(3);
      expect(mockRes.status).toHaveBeenCalledWith(429);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: 'Test rate limit exceeded'
        })
      );
    });

    it('should include retry-after header in 429 response', () => {
      const limiter = createRateLimiter({
        max: 1,
        windowMs: 60000,
        endpoint: 'test'
      });

      // First request passes
      limiter(mockReq, mockRes, mockNext);
      
      // Second request blocked
      limiter(mockReq, mockRes, mockNext);

      expect(mockRes.set).toHaveBeenCalledWith(
        'Retry-After',
        expect.any(Number)
      );
    });

    it('should add rate limit headers to successful responses', () => {
      const limiter = createRateLimiter({
        max: 10,
        windowMs: 60000,
        endpoint: 'test'
      });

      limiter(mockReq, mockRes, mockNext);

      expect(mockRes.set).toHaveBeenCalledWith(
        expect.objectContaining({
          'X-RateLimit-Limit': 10,
          'X-RateLimit-Remaining': 9
        })
      );
    });
  });

  describe('Sliding Window Algorithm', () => {
    it('should allow requests after window expires', (done) => {
      const limiter = createRateLimiter({
        max: 2,
        windowMs: 100, // 100ms window
        endpoint: 'test'
      });

      // Make 2 requests (fill the limit)
      limiter(mockReq, mockRes, mockNext);
      limiter(mockReq, mockRes, mockNext);

      // Third request should be blocked
      limiter(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(429);

      // Wait for window to expire
      setTimeout(() => {
        // Reset mocks
        mockRes.status.mockClear();
        mockNext.mockClear();

        // Request should now pass
        limiter(mockReq, mockRes, mockNext);
        expect(mockNext).toHaveBeenCalled();
        expect(mockRes.status).not.toHaveBeenCalled();
        done();
      }, 150);
    }, 300);
  });

  describe('Per-User Rate Limiting', () => {
    it('should track rate limits separately for different users', () => {
      const limiter = createRateLimiter({
        max: 2,
        windowMs: 60000,
        endpoint: 'test'
      });

      const user1Req = { ...mockReq, user: { id: 'user-1', email: 'user1@test.com' } };
      const user2Req = { ...mockReq, user: { id: 'user-2', email: 'user2@test.com' } };

      // User 1 makes 2 requests
      limiter(user1Req, mockRes, mockNext);
      limiter(user1Req, mockRes, mockNext);

      // User 2 should still be able to make requests
      limiter(user2Req, mockRes, mockNext);
      limiter(user2Req, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledTimes(4);
      expect(mockRes.status).not.toHaveBeenCalled();

      // Clean up
      clearRateLimit('user-1');
      clearRateLimit('user-2');
    });

    it('should skip rate limiting for unauthenticated requests', () => {
      const limiter = createRateLimiter({
        max: 1,
        windowMs: 60000,
        endpoint: 'test'
      });

      const unauthReq = { ...mockReq, user: null };

      // Multiple requests should pass
      limiter(unauthReq, mockRes, mockNext);
      limiter(unauthReq, mockRes, mockNext);
      limiter(unauthReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledTimes(3);
      expect(mockRes.status).not.toHaveBeenCalled();
    });
  });

  describe('Pre-configured Rate Limiters', () => {
    it('should have gemini rate limiter configured', () => {
      expect(rateLimiters.gemini).toBeDefined();
      expect(typeof rateLimiters.gemini).toBe('function');
    });

    it('should have googleMaps rate limiter configured', () => {
      expect(rateLimiters.googleMaps).toBeDefined();
      expect(typeof rateLimiters.googleMaps).toBe('function');
    });

    it('should have general rate limiter configured', () => {
      expect(rateLimiters.general).toBeDefined();
      expect(typeof rateLimiters.general).toBe('function');
    });
  });

  describe('Rate Limit Status', () => {
    it('should return correct rate limit status', () => {
      const limiter = createRateLimiter({
        max: 5,
        windowMs: 60000,
        endpoint: 'test'
      });

      // Make 3 requests
      for (let i = 0; i < 3; i++) {
        limiter(mockReq, mockRes, mockNext);
      }

      const status = getRateLimitStatus('test-user-123', 'test', 60000);
      expect(status.requestCount).toBe(3);
      expect(status.oldestRequest).toBeDefined();
      expect(status.newestRequest).toBeDefined();
    });

    it('should return zero count for user with no requests', () => {
      const status = getRateLimitStatus('new-user', 'test', 60000);
      expect(status.requestCount).toBe(0);
      expect(status.oldestRequest).toBeNull();
      expect(status.newestRequest).toBeNull();
    });
  });

  describe('Clear Rate Limit', () => {
    it('should clear rate limit for specific endpoint', () => {
      const limiter = createRateLimiter({
        max: 2,
        windowMs: 60000,
        endpoint: 'test'
      });

      // Fill the limit
      limiter(mockReq, mockRes, mockNext);
      limiter(mockReq, mockRes, mockNext);

      // Clear rate limit
      clearRateLimit('test-user-123', 'test');

      // Reset mocks
      mockRes.status.mockClear();
      mockNext.mockClear();

      // Should be able to make requests again
      limiter(mockReq, mockRes, mockNext);
      limiter(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledTimes(2);
      expect(mockRes.status).not.toHaveBeenCalled();
    });

    it('should clear all rate limits for a user', () => {
      const limiter1 = createRateLimiter({
        max: 1,
        windowMs: 60000,
        endpoint: 'endpoint1'
      });

      const limiter2 = createRateLimiter({
        max: 1,
        windowMs: 60000,
        endpoint: 'endpoint2'
      });

      // Fill both limits
      limiter1(mockReq, mockRes, mockNext);
      limiter2(mockReq, mockRes, mockNext);

      // Clear all for user
      clearRateLimit('test-user-123');

      // Reset mocks
      mockRes.status.mockClear();
      mockNext.mockClear();

      // Should be able to make requests again on both endpoints
      limiter1(mockReq, mockRes, mockNext);
      limiter2(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledTimes(2);
      expect(mockRes.status).not.toHaveBeenCalled();
    });
  });

  describe('Statistics', () => {
    it('should return rate limiter statistics', () => {
      const stats = getStats();
      
      expect(stats).toHaveProperty('totalKeys');
      expect(stats).toHaveProperty('memoryUsage');
      expect(stats).toHaveProperty('configs');
      expect(stats.configs).toHaveProperty('gemini');
      expect(stats.configs).toHaveProperty('googleMaps');
      expect(stats.configs).toHaveProperty('general');
    });

    it('should show correct configuration values', () => {
      const stats = getStats();
      
      expect(stats.configs.gemini.max).toBe(100);
      expect(stats.configs.gemini.windowMs).toBe(60 * 60 * 1000); // 1 hour
      
      expect(stats.configs.googleMaps.max).toBe(500);
      expect(stats.configs.googleMaps.windowMs).toBe(24 * 60 * 60 * 1000); // 24 hours
      
      expect(stats.configs.general.max).toBe(1000);
      expect(stats.configs.general.windowMs).toBe(15 * 60 * 1000); // 15 minutes
    });
  });
});
