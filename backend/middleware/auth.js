const jwt = require('jsonwebtoken');
const User = require('../models/User');
const authService = require('../services/authService');
const logger = require('../services/loggerService');

// Protect routes — verify JWT
const protect = async (req, res, next) => {
    try {
        let token;
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }

        if (!token) {
            return res.status(401).json({ success: false, message: 'Not authorized — no token' });
        }

        // Use authService to verify JWT
        const result = await authService.verifyJWT(token);
        
        // Fetch full user object
        req.user = await User.findById(result.user.id);

        if (!req.user) {
            return res.status(401).json({ success: false, message: 'User not found' });
        }

        next();
    } catch (error) {
        logger.warn('JWT verification failed in middleware', {
            error: error.message,
            code: error.code,
        });

        return res.status(401).json({ 
            success: false, 
            message: error.message || 'Not authorized — invalid token',
            code: error.code || 'auth/invalid-token',
        });
    }
};

// Role-based access guard
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: `Role '${req.user.role}' is not authorized to access this route`,
            });
        }
        next();
    };
};

module.exports = { protect, authorize };
