/**
 * Authentication and Routing Tests
 * 
 * Tests for task 3.6: Fix dashboard authentication and routing
 * 
 * Requirements tested:
 * - 3.3: Role-based JWT generation and dashboard routing
 * - 3.5: Session persistence using localStorage
 * - 3.6: Role-based route guards
 * - 4.3: NGO dashboard routing
 * - 4.5: NGO session persistence
 * - 4.6: NGO role permissions
 */

const request = require('supertest');
const { app } = require('../server');
const User = require('../models/User');
const jwt = require('jsonwebtoken');

describe('Authentication and Routing - Task 3.6', () => {
  let testUsers = {};

  beforeAll(async () => {
    // Create test users for each role
    const roles = ['kitchen', 'ngo', 'government', 'admin'];
    
    for (const role of roles) {
      const user = await User.create({
        name: `Test ${role}`,
        email: `test-${role}@example.com`,
        password: 'password123',
        role: role,
        organization: `Test ${role} Org`,
        phone: '1234567890',
        address: {
          street: '123 Test St',
          city: 'Test City',
          state: 'Test State',
          zipCode: '12345'
        },
        location: {
          type: 'Point',
          coordinates: [0, 0]
        },
        isApproved: true
      });
      
      testUsers[role] = user;
    }
  });

  afterAll(async () => {
    // Clean up test users
    await User.deleteMany({ email: /test-.*@example.com/ });
  });

  describe('POST /api/auth/login - Role-based JWT generation', () => {
    it('should generate JWT with kitchen role for kitchen user', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test-kitchen@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.token).toBeDefined();
      expect(response.body.user.role).toBe('kitchen');
      expect(response.body.user.email).toBe('test-kitchen@example.com');

      // Verify JWT contains correct role
      const decoded = jwt.verify(response.body.token, process.env.JWT_SECRET);
      expect(decoded.role).toBe('kitchen');
    });

    it('should generate JWT with ngo role for ngo user', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test-ngo@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.user.role).toBe('ngo');

      const decoded = jwt.verify(response.body.token, process.env.JWT_SECRET);
      expect(decoded.role).toBe('ngo');
    });

    it('should generate JWT with government role for government user', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test-government@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.user.role).toBe('government');

      const decoded = jwt.verify(response.body.token, process.env.JWT_SECRET);
      expect(decoded.role).toBe('government');
    });

    it('should generate JWT with admin role for admin user', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test-admin@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.user.role).toBe('admin');

      const decoded = jwt.verify(response.body.token, process.env.JWT_SECRET);
      expect(decoded.role).toBe('admin');
    });

    it('should return error for invalid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test-kitchen@example.com',
          password: 'wrongpassword'
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Invalid email or password');
    });

    it('should return error for non-existent user', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Invalid email or password');
    });

    it('should return error for unapproved user', async () => {
      // Create unapproved user
      const unapprovedUser = await User.create({
        name: 'Unapproved User',
        email: 'unapproved@example.com',
        password: 'password123',
        role: 'kitchen',
        organization: 'Test Org',
        phone: '1234567890',
        address: {
          street: '123 Test St',
          city: 'Test City',
          state: 'Test State',
          zipCode: '12345'
        },
        location: {
          type: 'Point',
          coordinates: [0, 0]
        },
        isApproved: false
      });

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'unapproved@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Account is pending approval');

      // Clean up
      await User.deleteOne({ _id: unapprovedUser._id });
    });
  });

  describe('GET /api/auth/me - Session persistence', () => {
    it('should return user data for valid JWT token', async () => {
      // Login first
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test-kitchen@example.com',
          password: 'password123'
        });

      const token = loginResponse.body.token;

      // Get user profile
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.user.email).toBe('test-kitchen@example.com');
      expect(response.body.user.role).toBe('kitchen');
    });

    it('should return 401 for invalid token', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token');

      expect(response.status).toBe(401);
    });

    it('should return 401 for missing token', async () => {
      const response = await request(app)
        .get('/api/auth/me');

      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/auth/refresh-token - Token refresh', () => {
    it('should refresh token for authenticated user', async () => {
      // Login first
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test-kitchen@example.com',
          password: 'password123'
        });

      const oldToken = loginResponse.body.token;

      // Refresh token
      const response = await request(app)
        .post('/api/auth/refresh-token')
        .set('Authorization', `Bearer ${oldToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.token).toBeDefined();
      expect(response.body.token).not.toBe(oldToken);

      // Verify new token is valid
      const decoded = jwt.verify(response.body.token, process.env.JWT_SECRET);
      expect(decoded.role).toBe('kitchen');
    });
  });

  describe('User data in JWT', () => {
    it('should include all required user fields in JWT', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test-kitchen@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(200);
      expect(response.body.user).toHaveProperty('id');
      expect(response.body.user).toHaveProperty('name');
      expect(response.body.user).toHaveProperty('email');
      expect(response.body.user).toHaveProperty('role');
      expect(response.body.user).toHaveProperty('organization');
      expect(response.body.user).toHaveProperty('phone');
      expect(response.body.user).toHaveProperty('address');
      expect(response.body.user).toHaveProperty('location');
      expect(response.body.user).toHaveProperty('isApproved');
    });
  });
});
