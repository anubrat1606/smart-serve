const AuditLog = require('../models/AuditLog');

/**
 * Middleware to create audit log entries for FoodLog operations
 * Captures user ID, timestamp, and before/after states
 * Ensures immutability through the AuditLog model
 */

/**
 * Create audit log entry after FoodLog creation
 * @param {Object} foodLog - The created FoodLog document
 * @param {Object} user - The authenticated user
 * @param {Object} metadata - Additional metadata (ipAddress, userAgent, etc.)
 */
async function logFoodLogCreate(foodLog, user, metadata = {}) {
    try {
        await AuditLog.create({
            entityType: 'FoodLog',
            entityId: foodLog._id,
            action: 'create',
            userId: user._id,
            userRole: user.role,
            changes: {
                before: null,
                after: foodLog.toObject(),
            },
            metadata: {
                ipAddress: metadata.ipAddress,
                userAgent: metadata.userAgent,
                apiEndpoint: metadata.apiEndpoint,
                requestId: metadata.requestId,
            },
            timestamp: new Date(),
            immutable: true,
        });
    } catch (error) {
        // Log error but don't fail the main operation
        console.error('Failed to create audit log for FoodLog creation:', error);
    }
}

/**
 * Create audit log entry after FoodLog update
 * @param {Object} beforeState - The FoodLog state before update
 * @param {Object} afterState - The FoodLog state after update
 * @param {Object} user - The authenticated user
 * @param {Object} metadata - Additional metadata
 */
async function logFoodLogUpdate(beforeState, afterState, user, metadata = {}) {
    try {
        await AuditLog.create({
            entityType: 'FoodLog',
            entityId: afterState._id,
            action: 'update',
            userId: user._id,
            userRole: user.role,
            changes: {
                before: beforeState,
                after: afterState,
            },
            metadata: {
                ipAddress: metadata.ipAddress,
                userAgent: metadata.userAgent,
                apiEndpoint: metadata.apiEndpoint,
                requestId: metadata.requestId,
            },
            timestamp: new Date(),
            immutable: true,
        });
    } catch (error) {
        console.error('Failed to create audit log for FoodLog update:', error);
    }
}

/**
 * Create audit log entry after FoodLog deletion
 * @param {Object} foodLog - The deleted FoodLog document
 * @param {Object} user - The authenticated user
 * @param {Object} metadata - Additional metadata
 */
async function logFoodLogDelete(foodLog, user, metadata = {}) {
    try {
        await AuditLog.create({
            entityType: 'FoodLog',
            entityId: foodLog._id,
            action: 'delete',
            userId: user._id,
            userRole: user.role,
            changes: {
                before: foodLog.toObject(),
                after: null,
            },
            metadata: {
                ipAddress: metadata.ipAddress,
                userAgent: metadata.userAgent,
                apiEndpoint: metadata.apiEndpoint,
                requestId: metadata.requestId,
            },
            timestamp: new Date(),
            immutable: true,
        });
    } catch (error) {
        console.error('Failed to create audit log for FoodLog deletion:', error);
    }
}

/**
 * Extract metadata from Express request object
 * @param {Object} req - Express request object
 * @returns {Object} Metadata object
 */
function extractMetadata(req) {
    return {
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get('user-agent'),
        apiEndpoint: `${req.method} ${req.originalUrl || req.url}`,
        requestId: req.id || req.headers['x-request-id'],
    };
}

module.exports = {
    logFoodLogCreate,
    logFoodLogUpdate,
    logFoodLogDelete,
    extractMetadata,
};
