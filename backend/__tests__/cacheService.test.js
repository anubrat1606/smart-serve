const cacheService = require('../services/cacheService');

describe('CacheService', () => {
  beforeEach(() => {
    // Clear cache before each test
    cacheService.flush();
  });

  afterAll(() => {
    // Clean up after all tests
    cacheService.flush();
  });

  describe('generateKey', () => {
    it('should generate consistent MD5 hash for same data', () => {
      const data = { query: 'test', params: { limit: 10 } };
      const key1 = cacheService.generateKey('test', data);
      const key2 = cacheService.generateKey('test', data);
      
      expect(key1).toBe(key2);
      expect(key1).toMatch(/^test:[a-f0-9]{32}$/);
    });

    it('should generate different hashes for different data', () => {
      const data1 = { query: 'test1' };
      const data2 = { query: 'test2' };
      
      const key1 = cacheService.generateKey('test', data1);
      const key2 = cacheService.generateKey('test', data2);
      
      expect(key1).not.toBe(key2);
    });

    it('should include prefix in generated key', () => {
      const data = { query: 'test' };
      const key = cacheService.generateKey('gemini', data);
      
      expect(key).toMatch(/^gemini:/);
    });
  });

  describe('set and get', () => {
    it('should store and retrieve cached values', () => {
      const key = 'test:key';
      const value = { result: 'test data' };
      
      const setResult = cacheService.set(key, value);
      expect(setResult).toBe(true);
      
      const retrieved = cacheService.get(key);
      expect(retrieved).toEqual(value);
    });

    it('should return undefined for non-existent keys', () => {
      const retrieved = cacheService.get('non-existent-key');
      expect(retrieved).toBeUndefined();
    });

    it('should store values with custom TTL', () => {
      const key = 'test:ttl';
      const value = { data: 'test' };
      
      const setResult = cacheService.set(key, value, 1); // 1 second TTL
      expect(setResult).toBe(true);
      
      const retrieved = cacheService.get(key);
      expect(retrieved).toEqual(value);
    });

    it('should handle different data types', () => {
      const testCases = [
        { key: 'string', value: 'test string' },
        { key: 'number', value: 42 },
        { key: 'boolean', value: true },
        { key: 'array', value: [1, 2, 3] },
        { key: 'object', value: { nested: { data: 'value' } } }
      ];

      testCases.forEach(({ key, value }) => {
        cacheService.set(key, value);
        expect(cacheService.get(key)).toEqual(value);
      });
    });
  });

  describe('del', () => {
    it('should delete cached values', () => {
      const key = 'test:delete';
      const value = { data: 'test' };
      
      cacheService.set(key, value);
      expect(cacheService.get(key)).toEqual(value);
      
      const deleteCount = cacheService.del(key);
      expect(deleteCount).toBe(1);
      expect(cacheService.get(key)).toBeUndefined();
    });

    it('should return 0 when deleting non-existent key', () => {
      const deleteCount = cacheService.del('non-existent');
      expect(deleteCount).toBe(0);
    });
  });

  describe('flush', () => {
    it('should clear all cached values', () => {
      cacheService.set('key1', 'value1');
      cacheService.set('key2', 'value2');
      cacheService.set('key3', 'value3');
      
      expect(cacheService.get('key1')).toBe('value1');
      expect(cacheService.get('key2')).toBe('value2');
      
      cacheService.flush();
      
      expect(cacheService.get('key1')).toBeUndefined();
      expect(cacheService.get('key2')).toBeUndefined();
      expect(cacheService.get('key3')).toBeUndefined();
    });
  });

  describe('getStats', () => {
    it('should return cache statistics', () => {
      cacheService.set('key1', 'value1');
      cacheService.get('key1'); // hit
      cacheService.get('key2'); // miss
      
      const stats = cacheService.getStats();
      
      expect(stats).toHaveProperty('hits');
      expect(stats).toHaveProperty('misses');
      expect(stats).toHaveProperty('keys');
      expect(stats.hits).toBeGreaterThan(0);
      expect(stats.misses).toBeGreaterThan(0);
    });
  });

  describe('TTL configuration', () => {
    it('should have correct TTL values for different services', () => {
      expect(cacheService.TTL.GEMINI).toBe(3600); // 1 hour
      expect(cacheService.TTL.MAPS).toBe(300);    // 5 minutes
      expect(cacheService.TTL.ESG).toBe(900);     // 15 minutes
    });
  });

  describe('Cache round-trip', () => {
    it('should cache and retrieve API responses correctly', () => {
      const requestData = {
        endpoint: '/api/analytics',
        params: { userId: '123', dateRange: '30d' }
      };
      
      const apiResponse = {
        insights: ['insight1', 'insight2'],
        recommendations: ['rec1', 'rec2']
      };
      
      // Generate cache key
      const key = cacheService.generateKey('gemini', requestData);
      
      // First request - cache the response
      cacheService.set(key, apiResponse, cacheService.TTL.GEMINI);
      
      // Second request - retrieve from cache
      const cachedResponse = cacheService.get(key);
      
      expect(cachedResponse).toEqual(apiResponse);
      expect(cachedResponse).toBe(apiResponse); // Same reference (useClones: false)
    });

    it('should handle Maps API caching with shorter TTL', () => {
      const routeRequest = {
        origin: { lat: 40.7128, lng: -74.0060 },
        destination: { lat: 40.7589, lng: -73.9851 }
      };
      
      const routeResponse = {
        distance: '5.2 km',
        duration: '15 mins',
        route: [[40.7128, -74.0060], [40.7589, -73.9851]]
      };
      
      const key = cacheService.generateKey('maps', routeRequest);
      cacheService.set(key, routeResponse, cacheService.TTL.MAPS);
      
      const cached = cacheService.get(key);
      expect(cached).toEqual(routeResponse);
    });

    it('should handle ESG metrics caching', () => {
      const esgRequest = {
        startDate: '2024-01-01',
        endDate: '2024-01-31',
        filters: { region: 'north' }
      };
      
      const esgMetrics = {
        environmental: { wasteReduced: 1000 },
        social: { mealsServed: 500 },
        governance: { complianceRate: 95 }
      };
      
      const key = cacheService.generateKey('esg', esgRequest);
      cacheService.set(key, esgMetrics, cacheService.TTL.ESG);
      
      const cached = cacheService.get(key);
      expect(cached).toEqual(esgMetrics);
    });
  });
});
