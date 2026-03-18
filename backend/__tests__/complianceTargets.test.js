/**
 * Compliance Target Management Tests
 * Tests for Task 7.10: Implement compliance target management
 * 
 * Validates Requirement 7.5: Allow Government_User to set custom compliance targets per region
 */

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const ComplianceTarget = require('../models/ComplianceTarget');
const User = require('../models/User');
const jwt = require('jsonwebtoken');

describe('Compliance Target Management', () => {
    let governmentUser;
    let governmentToken;

    beforeAll(async () => {
        // Connect to test database
        if (mongoose.connection.readyState === 0) {
            await mongoose.connect(process.env.MONGODB_URI_TEST || process.env.MONGODB_URI);
        }

        // Create a government user for testing
        governmentUser = await User.create({
            name: 'Test Government User',
            email: 'government@test.com',
            role: 'government',
            organization: 'Test Government Agency',
            firebaseUid: 'test-gov-uid-' + Date.now(),
        });

        // Generate JWT token
        governmentToken = jwt.sign(
            { id: governmentUser._id, role: governmentUser.role },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    });

    afterAll(async () => {
        // Clean up test data
        await ComplianceTarget.deleteMany({ setBy: governmentUser._id });
        await User.deleteOne({ _id: governmentUser._id });
        await mongoose.connection.close();
    });

    beforeEach(async () => {
        // Clear compliance targets before each test
        await ComplianceTarget.deleteMany({ setBy: governmentUser._id });
    });

    describe('POST /api/esg/compliance/targets', () => {
        it('should create a compliance target with valid data', async () => {
            const targetData = {
                region: 'California',
                targetRate: 90,
                period: 'quarterly',
                notes: 'Increased target for Q1 2024'
            };

            const response = await request(app)
                .post('/api/esg/compliance/targets')
                .set('Authorization', `Bearer ${governmentToken}`)
                .send(targetData)
                .expect(201);

            expect(response.body.success).toBe(true);
            expect(response.body.data).toHaveProperty('id');
            expect(response.body.data.region).toBe(targetData.region);
            expect(response.body.data.targetRate).toBe(targetData.targetRate);
            expect(response.body.data.period).toBe(targetData.period);
            expect(response.body.data.notes).toBe(targetData.notes);
            expect(response.body.data).toHaveProperty('effectiveFrom');
            expect(response.body.data).toHaveProperty('createdAt');
        });

        it('should create a compliance target without optional notes', async () => {
            const targetData = {
                region: 'Texas',
                targetRate: 85,
                period: 'monthly'
            };

            const response = await request(app)
                .post('/api/esg/compliance/targets')
                .set('Authorization', `Bearer ${governmentToken}`)
                .send(targetData)
                .expect(201);

            expect(response.body.success).toBe(true);
            expect(response.body.data.region).toBe(targetData.region);
            expect(response.body.data.targetRate).toBe(targetData.targetRate);
            expect(response.body.data.period).toBe(targetData.period);
        });

        it('should reject request without region', async () => {
            const targetData = {
                targetRate: 90,
                period: 'quarterly'
            };

            const response = await request(app)
                .post('/api/esg/compliance/targets')
                .set('Authorization', `Bearer ${governmentToken}`)
                .send(targetData)
                .expect(400);

            expect(response.body.success).toBe(false);
            expect(response.body.message).toContain('Region is required');
        });

        it('should reject request without targetRate', async () => {
            const targetData = {
                region: 'California',
                period: 'quarterly'
            };

            const response = await request(app)
                .post('/api/esg/compliance/targets')
                .set('Authorization', `Bearer ${governmentToken}`)
                .send(targetData)
                .expect(400);

            expect(response.body.success).toBe(false);
            expect(response.body.message).toContain('Target rate is required');
        });

        it('should reject request without period', async () => {
            const targetData = {
                region: 'California',
                targetRate: 90
            };

            const response = await request(app)
                .post('/api/esg/compliance/targets')
                .set('Authorization', `Bearer ${governmentToken}`)
                .send(targetData)
                .expect(400);

            expect(response.body.success).toBe(false);
            expect(response.body.message).toContain('Period is required');
        });

        it('should reject targetRate below 0', async () => {
            const targetData = {
                region: 'California',
                targetRate: -5,
                period: 'quarterly'
            };

            const response = await request(app)
                .post('/api/esg/compliance/targets')
                .set('Authorization', `Bearer ${governmentToken}`)
                .send(targetData)
                .expect(400);

            expect(response.body.success).toBe(false);
            expect(response.body.message).toContain('between 0 and 100');
        });

        it('should reject targetRate above 100', async () => {
            const targetData = {
                region: 'California',
                targetRate: 105,
                period: 'quarterly'
            };

            const response = await request(app)
                .post('/api/esg/compliance/targets')
                .set('Authorization', `Bearer ${governmentToken}`)
                .send(targetData)
                .expect(400);

            expect(response.body.success).toBe(false);
            expect(response.body.message).toContain('between 0 and 100');
        });

        it('should reject invalid period', async () => {
            const targetData = {
                region: 'California',
                targetRate: 90,
                period: 'weekly'
            };

            const response = await request(app)
                .post('/api/esg/compliance/targets')
                .set('Authorization', `Bearer ${governmentToken}`)
                .send(targetData)
                .expect(400);

            expect(response.body.success).toBe(false);
            expect(response.body.message).toContain('Invalid period');
        });

        it('should accept targetRate of 0', async () => {
            const targetData = {
                region: 'California',
                targetRate: 0,
                period: 'quarterly'
            };

            const response = await request(app)
                .post('/api/esg/compliance/targets')
                .set('Authorization', `Bearer ${governmentToken}`)
                .send(targetData)
                .expect(201);

            expect(response.body.success).toBe(true);
            expect(response.body.data.targetRate).toBe(0);
        });

        it('should accept targetRate of 100', async () => {
            const targetData = {
                region: 'California',
                targetRate: 100,
                period: 'quarterly'
            };

            const response = await request(app)
                .post('/api/esg/compliance/targets')
                .set('Authorization', `Bearer ${governmentToken}`)
                .send(targetData)
                .expect(201);

            expect(response.body.success).toBe(true);
            expect(response.body.data.targetRate).toBe(100);
        });
    });

    describe('GET /api/esg/compliance/targets', () => {
        beforeEach(async () => {
            // Create test targets
            await ComplianceTarget.create([
                {
                    region: 'California',
                    targetRate: 90,
                    period: 'quarterly',
                    setBy: governmentUser._id,
                    notes: 'Q1 target'
                },
                {
                    region: 'California',
                    targetRate: 85,
                    period: 'monthly',
                    setBy: governmentUser._id,
                    notes: 'Monthly target'
                },
                {
                    region: 'Texas',
                    targetRate: 88,
                    period: 'quarterly',
                    setBy: governmentUser._id,
                    notes: 'Texas Q1 target'
                }
            ]);
        });

        it('should retrieve all compliance targets', async () => {
            const response = await request(app)
                .get('/api/esg/compliance/targets')
                .set('Authorization', `Bearer ${governmentToken}`)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.data).toBeInstanceOf(Array);
            expect(response.body.data.length).toBe(3);
            expect(response.body.count).toBe(3);
        });

        it('should filter targets by region', async () => {
            const response = await request(app)
                .get('/api/esg/compliance/targets')
                .query({ region: 'California' })
                .set('Authorization', `Bearer ${governmentToken}`)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.data).toBeInstanceOf(Array);
            expect(response.body.data.length).toBe(2);
            expect(response.body.data.every(t => t.region === 'California')).toBe(true);
        });

        it('should filter targets by period', async () => {
            const response = await request(app)
                .get('/api/esg/compliance/targets')
                .query({ period: 'quarterly' })
                .set('Authorization', `Bearer ${governmentToken}`)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.data).toBeInstanceOf(Array);
            expect(response.body.data.length).toBe(2);
            expect(response.body.data.every(t => t.period === 'quarterly')).toBe(true);
        });

        it('should filter targets by both region and period', async () => {
            const response = await request(app)
                .get('/api/esg/compliance/targets')
                .query({ region: 'California', period: 'quarterly' })
                .set('Authorization', `Bearer ${governmentToken}`)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.data).toBeInstanceOf(Array);
            expect(response.body.data.length).toBe(1);
            expect(response.body.data[0].region).toBe('California');
            expect(response.body.data[0].period).toBe('quarterly');
        });

        it('should return empty array when no targets match filters', async () => {
            const response = await request(app)
                .get('/api/esg/compliance/targets')
                .query({ region: 'NonExistentRegion' })
                .set('Authorization', `Bearer ${governmentToken}`)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.data).toBeInstanceOf(Array);
            expect(response.body.data.length).toBe(0);
            expect(response.body.count).toBe(0);
        });

        it('should reject invalid period filter', async () => {
            const response = await request(app)
                .get('/api/esg/compliance/targets')
                .query({ period: 'invalid' })
                .set('Authorization', `Bearer ${governmentToken}`)
                .expect(400);

            expect(response.body.success).toBe(false);
            expect(response.body.message).toContain('Invalid period');
        });

        it('should include setBy user information', async () => {
            const response = await request(app)
                .get('/api/esg/compliance/targets')
                .set('Authorization', `Bearer ${governmentToken}`)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.data[0]).toHaveProperty('setBy');
            expect(response.body.data[0].setBy).toHaveProperty('id');
            expect(response.body.data[0].setBy).toHaveProperty('name');
            expect(response.body.data[0].setBy).toHaveProperty('email');
        });

        it('should return targets sorted by most recent first', async () => {
            const response = await request(app)
                .get('/api/esg/compliance/targets')
                .set('Authorization', `Bearer ${governmentToken}`)
                .expect(200);

            expect(response.body.success).toBe(true);
            const dates = response.body.data.map(t => new Date(t.effectiveFrom));
            
            // Check that dates are in descending order
            for (let i = 0; i < dates.length - 1; i++) {
                expect(dates[i].getTime()).toBeGreaterThanOrEqual(dates[i + 1].getTime());
            }
        });
    });

    describe('Round-trip test', () => {
        it('should store and retrieve the same compliance target data', async () => {
            const targetData = {
                region: 'New York',
                targetRate: 92.5,
                period: 'annual',
                notes: 'Annual target for 2024'
            };

            // Create target
            const createResponse = await request(app)
                .post('/api/esg/compliance/targets')
                .set('Authorization', `Bearer ${governmentToken}`)
                .send(targetData)
                .expect(201);

            expect(createResponse.body.success).toBe(true);
            const createdId = createResponse.body.data.id;

            // Retrieve targets
            const getResponse = await request(app)
                .get('/api/esg/compliance/targets')
                .query({ region: targetData.region })
                .set('Authorization', `Bearer ${governmentToken}`)
                .expect(200);

            expect(getResponse.body.success).toBe(true);
            const retrievedTarget = getResponse.body.data.find(t => t.id === createdId);
            
            expect(retrievedTarget).toBeDefined();
            expect(retrievedTarget.region).toBe(targetData.region);
            expect(retrievedTarget.targetRate).toBe(targetData.targetRate);
            expect(retrievedTarget.period).toBe(targetData.period);
            expect(retrievedTarget.notes).toBe(targetData.notes);
        });
    });
});
