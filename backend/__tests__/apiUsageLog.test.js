const mongoose = require('mongoose');
const APIUsageLog = require('../models/APIUsageLog');

describe('APIUsageLog Model', () => {
  beforeAll(async () => {
    // Connect to test database
    const mongoUri = process.env.MONGODB_URI_TEST || 'mongodb://localhost:27017/smartserve-test';
    await mongoose.connect(mongoUri);
  });

  afterAll(async () => {
    // Clean up and disconnect
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  });

  afterEach(async () => {
    // Clear the collection after each test
    await APIUsageLog.deleteMany({});
  });

  describe('Schema Validation', () => {
    it('should create a valid API usage log', async () => {
      const logData = {
        userId: new mongoose.Types.ObjectId(),
        apiService: 'gemini',
        endpoint: 'generateWasteInsights',
        requestData: { kitchenId: 'test-kitchen', logCount: 10 },
        responseStatus: 'success',
        responseTime: 1500,
        tokensUsed: 250
      };

      const log = await APIUsageLog.create(logData);

      expect(log._id).toBeDefined();
      expect(log.userId.toString()).toBe(logData.userId.toString());
      expect(log.apiService).toBe('gemini');
      expect(log.endpoint).toBe('generateWasteInsights');
      expect(log.responseStatus).toBe('success');
      expect(log.responseTime).toBe(1500);
      expect(log.tokensUsed).toBe(250);
      expect(log.timestamp).toBeDefined();
    });

    it('should create a log for google_maps service', async () => {
      const logData = {
        userId: new mongoose.Types.ObjectId(),
        apiService: 'google_maps',
        endpoint: 'calculateRoute',
        requestData: { origin: { lat: 40.7, lng: -74.0 }, destination: { lat: 40.8, lng: -73.9 } },
        responseStatus: 'success',
        responseTime: 800
      };

      const log = await APIUsageLog.create(logData);

      expect(log.apiService).toBe('google_maps');
      expect(log.tokensUsed).toBeNull();
    });

    it('should create a log with error status', async () => {
      const logData = {
        userId: new mongoose.Types.ObjectId(),
        apiService: 'gemini',
        endpoint: 'generateESGRecommendations',
        requestData: {},
        responseStatus: 'error',
        responseTime: 500,
        errorMessage: 'API quota exceeded'
      };

      const log = await APIUsageLog.create(logData);

      expect(log.responseStatus).toBe('error');
      expect(log.errorMessage).toBe('API quota exceeded');
    });

    it('should create a log with rate_limited status', async () => {
      const logData = {
        userId: new mongoose.Types.ObjectId(),
        apiService: 'google_maps',
        endpoint: 'getETA',
        requestData: {},
        responseStatus: 'rate_limited',
        responseTime: 100,
        errorMessage: 'Rate limit exceeded'
      };

      const log = await APIUsageLog.create(logData);

      expect(log.responseStatus).toBe('rate_limited');
    });

    it('should require userId', async () => {
      const logData = {
        apiService: 'gemini',
        endpoint: 'test',
        responseStatus: 'success',
        responseTime: 100
      };

      await expect(APIUsageLog.create(logData)).rejects.toThrow();
    });

    it('should require apiService', async () => {
      const logData = {
        userId: new mongoose.Types.ObjectId(),
        endpoint: 'test',
        responseStatus: 'success',
        responseTime: 100
      };

      await expect(APIUsageLog.create(logData)).rejects.toThrow();
    });

    it('should only accept valid apiService values', async () => {
      const logData = {
        userId: new mongoose.Types.ObjectId(),
        apiService: 'invalid_service',
        endpoint: 'test',
        responseStatus: 'success',
        responseTime: 100
      };

      await expect(APIUsageLog.create(logData)).rejects.toThrow();
    });

    it('should only accept valid responseStatus values', async () => {
      const logData = {
        userId: new mongoose.Types.ObjectId(),
        apiService: 'gemini',
        endpoint: 'test',
        responseStatus: 'invalid_status',
        responseTime: 100
      };

      await expect(APIUsageLog.create(logData)).rejects.toThrow();
    });
  });

  describe('Indexes', () => {
    it('should have index on userId', async () => {
      const indexes = await APIUsageLog.collection.getIndexes();
      expect(indexes).toHaveProperty('userId_1');
    });

    it('should have index on apiService', async () => {
      const indexes = await APIUsageLog.collection.getIndexes();
      expect(indexes).toHaveProperty('apiService_1');
    });

    it('should have index on timestamp', async () => {
      const indexes = await APIUsageLog.collection.getIndexes();
      expect(indexes).toHaveProperty('timestamp_1');
    });

    it('should have compound index on userId and timestamp', async () => {
      const indexes = await APIUsageLog.collection.getIndexes();
      expect(indexes).toHaveProperty('userId_1_timestamp_-1');
    });

    it('should have compound index on apiService and timestamp', async () => {
      const indexes = await APIUsageLog.collection.getIndexes();
      expect(indexes).toHaveProperty('apiService_1_timestamp_-1');
    });
  });

  describe('Query Performance', () => {
    beforeEach(async () => {
      // Create test data
      const userId1 = new mongoose.Types.ObjectId();
      const userId2 = new mongoose.Types.ObjectId();
      
      const logs = [];
      for (let i = 0; i < 10; i++) {
        logs.push({
          userId: i < 5 ? userId1 : userId2,
          apiService: i % 2 === 0 ? 'gemini' : 'google_maps',
          endpoint: 'test',
          responseStatus: 'success',
          responseTime: 100 + i * 10,
          timestamp: new Date(Date.now() - i * 3600000) // Each log 1 hour apart
        });
      }
      
      await APIUsageLog.insertMany(logs);
    });

    it('should query logs by userId', async () => {
      const logs = await APIUsageLog.find().sort({ timestamp: -1 });
      const userId = logs[0].userId;
      
      const userLogs = await APIUsageLog.find({ userId }).sort({ timestamp: -1 });
      
      expect(userLogs.length).toBeGreaterThan(0);
      userLogs.forEach(log => {
        expect(log.userId.toString()).toBe(userId.toString());
      });
    });

    it('should query logs by apiService', async () => {
      const geminiLogs = await APIUsageLog.find({ apiService: 'gemini' });
      
      expect(geminiLogs.length).toBeGreaterThan(0);
      geminiLogs.forEach(log => {
        expect(log.apiService).toBe('gemini');
      });
    });

    it('should query logs by date range', async () => {
      const endDate = new Date();
      const startDate = new Date(Date.now() - 5 * 3600000); // 5 hours ago
      
      const recentLogs = await APIUsageLog.find({
        timestamp: { $gte: startDate, $lte: endDate }
      });
      
      expect(recentLogs.length).toBeGreaterThan(0);
      recentLogs.forEach(log => {
        expect(log.timestamp.getTime()).toBeGreaterThanOrEqual(startDate.getTime());
        expect(log.timestamp.getTime()).toBeLessThanOrEqual(endDate.getTime());
      });
    });

    it('should query logs by userId and apiService', async () => {
      const logs = await APIUsageLog.find().sort({ timestamp: -1 });
      const userId = logs[0].userId;
      
      const userGeminiLogs = await APIUsageLog.find({
        userId,
        apiService: 'gemini'
      });
      
      userGeminiLogs.forEach(log => {
        expect(log.userId.toString()).toBe(userId.toString());
        expect(log.apiService).toBe('gemini');
      });
    });
  });

  describe('Aggregation', () => {
    beforeEach(async () => {
      const userId = new mongoose.Types.ObjectId();
      
      const logs = [
        {
          userId,
          apiService: 'gemini',
          endpoint: 'generateWasteInsights',
          responseStatus: 'success',
          responseTime: 1500,
          tokensUsed: 250
        },
        {
          userId,
          apiService: 'gemini',
          endpoint: 'generateESGRecommendations',
          responseStatus: 'success',
          responseTime: 1200,
          tokensUsed: 200
        },
        {
          userId,
          apiService: 'google_maps',
          endpoint: 'calculateRoute',
          responseStatus: 'success',
          responseTime: 800
        },
        {
          userId,
          apiService: 'gemini',
          endpoint: 'generateWasteInsights',
          responseStatus: 'error',
          responseTime: 500,
          errorMessage: 'API error'
        }
      ];
      
      await APIUsageLog.insertMany(logs);
    });

    it('should calculate total tokens used', async () => {
      const result = await APIUsageLog.aggregate([
        { $match: { apiService: 'gemini', tokensUsed: { $ne: null } } },
        { $group: { _id: null, totalTokens: { $sum: '$tokensUsed' } } }
      ]);
      
      expect(result[0].totalTokens).toBe(450); // 250 + 200
    });

    it('should calculate average response time by service', async () => {
      const result = await APIUsageLog.aggregate([
        { $group: { 
          _id: '$apiService', 
          avgResponseTime: { $avg: '$responseTime' },
          count: { $sum: 1 }
        } }
      ]);
      
      expect(result.length).toBe(2); // gemini and google_maps
      
      const geminiStats = result.find(r => r._id === 'gemini');
      expect(geminiStats.count).toBe(3);
      expect(geminiStats.avgResponseTime).toBeCloseTo(1066.67, 0); // (1500 + 1200 + 500) / 3
    });

    it('should count errors by service', async () => {
      const result = await APIUsageLog.aggregate([
        { $match: { responseStatus: 'error' } },
        { $group: { _id: '$apiService', errorCount: { $sum: 1 } } }
      ]);
      
      const geminiErrors = result.find(r => r._id === 'gemini');
      expect(geminiErrors.errorCount).toBe(1);
    });
  });
});
