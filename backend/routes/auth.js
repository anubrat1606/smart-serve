const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const authService = require('../services/authService');
const logger = require('../services/loggerService');

const router = express.Router();

// Generate JWT token
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    });
};

// @route   POST /api/auth/register
// @desc    Register a new user
router.post('/register', async (req, res) => {
    try {
        const { name, email, password, role, organization, phone, address, location, capacity } = req.body;

        // Check if user exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ success: false, message: 'Email already registered' });
        }

        const user = await User.create({
            name,
            email,
            password,
            role,
            organization,
            phone,
            address,
            location: location || { type: 'Point', coordinates: [0, 0] },
            capacity: capacity || 0,
        });

        const token = generateToken(user._id);

        res.status(201).json({
            success: true,
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                organization: user.organization,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   POST /api/auth/login
// @desc    Login user with email/password or Firebase token
router.post('/login', async (req, res) => {
    try {
        const { email, password, firebaseToken } = req.body;

        // If Firebase token is provided, use Firebase authentication
        if (firebaseToken) {
            try {
                const result = await authService.authenticateUser(firebaseToken);
                
                logger.info('Firebase authentication successful', {
                    userId: result.user.id,
                    email: result.user.email,
                    role: result.user.role,
                    ip: req.ip || req.connection.remoteAddress,
                    userAgent: req.get('user-agent') || 'N/A',
                });

                return res.json(result);
            } catch (error) {
                logger.logAuthFailure(
                    email || 'N/A',
                    error.message || 'Firebase authentication failed',
                    req
                );

                return res.status(401).json({ 
                    success: false, 
                    message: error.message || 'Authentication failed',
                    code: error.code || 'auth/internal-error',
                });
            }
        }

        // Traditional email/password authentication
        if (!email || !password) {
            logger.logAuthFailure(email || 'N/A', 'Missing email or password', req);
            return res.status(400).json({ success: false, message: 'Please provide email and password' });
        }

        const user = await User.findOne({ email }).select('+password');
        if (!user) {
            logger.logAuthFailure(email, 'User not found', req);
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            logger.logAuthFailure(email, 'Invalid password', req);
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        // Check if user is approved
        if (!user.isApproved) {
            logger.logAuthFailure(email, 'Account not approved', req);
            return res.status(401).json({ success: false, message: 'Account is pending approval' });
        }

        const token = generateToken(user._id);

        logger.info('User authenticated successfully', {
            userId: user._id,
            email: user.email,
            role: user.role,
            ip: req.ip || req.connection.remoteAddress,
            userAgent: req.get('user-agent') || 'N/A',
        });

        res.json({
            success: true,
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                organization: user.organization,
                phone: user.phone,
                address: user.address,
                location: user.location,
                capacity: user.capacity,
                isApproved: user.isApproved,
            },
        });
    } catch (error) {
        logger.logError('Login error', {
            error: error.message,
            stack: error.stack,
        });
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   POST /api/auth/firebase-login
// @desc    Login user with Firebase token
router.post('/firebase-login', async (req, res) => {
    try {
        const { firebaseToken } = req.body;

        if (!firebaseToken) {
            logger.logAuthFailure('N/A', 'No Firebase token provided', req);
            return res.status(400).json({ 
                success: false, 
                message: 'Please provide Firebase token' 
            });
        }

        // Authenticate user with Firebase token
        const result = await authService.authenticateUser(firebaseToken);

        // Log successful authentication
        logger.info('Firebase authentication successful', {
            userId: result.user.id,
            email: result.user.email,
            role: result.user.role,
            ip: req.ip || req.connection.remoteAddress,
            userAgent: req.get('user-agent') || 'N/A',
        });

        res.json(result);
    } catch (error) {
        // Log authentication failure
        logger.logAuthFailure(
            req.body.email || 'N/A',
            error.message || 'Firebase authentication failed',
            req
        );

        // Return user-friendly error message
        res.status(401).json({ 
            success: false, 
            message: error.message || 'Authentication failed',
            code: error.code || 'auth/internal-error',
        });
    }
});

// @route   GET /api/auth/me
// @desc    Get current user profile
router.get('/me', protect, async (req, res) => {
    try {
        const user = await User.findById(req.user._id);
        res.json({ success: true, user });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   PUT /api/auth/profile
// @desc    Update user profile
router.put('/profile', protect, async (req, res) => {
    try {
        const { name, phone, address, location, capacity, organization } = req.body;
        const user = await User.findByIdAndUpdate(
            req.user._id,
            { name, phone, address, location, capacity, organization },
            { new: true, runValidators: true }
        );
        res.json({ success: true, user });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   POST /api/auth/refresh-token
// @desc    Refresh JWT token
router.post('/refresh-token', protect, async (req, res) => {
    try {
        const result = await authService.refreshToken(req.user._id);
        
        logger.info('Token refreshed', {
            userId: req.user._id,
            email: req.user.email,
        });

        res.json(result);
    } catch (error) {
        logger.logError('Token refresh failed', {
            userId: req.user._id,
            error: error.message,
        });

        res.status(500).json({ 
            success: false, 
            message: error.message || 'Failed to refresh token',
        });
    }
});

module.exports = router;
