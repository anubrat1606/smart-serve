const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
    entityType: {
        type: String,
        required: true,
    },
    entityId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
    },
    action: {
        type: String,
        enum: ['create', 'update', 'delete', 'export'],
        required: true,
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    userRole: {
        type: String,
        required: true,
    },
    changes: {
        before: mongoose.Schema.Types.Mixed,
        after: mongoose.Schema.Types.Mixed,
    },
    metadata: {
        ipAddress: String,
        userAgent: String,
        apiEndpoint: String,
        requestId: String,
    },
    timestamp: {
        type: Date,
        default: Date.now,
        required: true,
    },
    immutable: {
        type: Boolean,
        default: true,
        required: true,
    },
}, {
    timestamps: false, // We use our own timestamp field
});

// Prevent updates and deletes to enforce immutability
auditLogSchema.pre('updateOne', function(next) {
    next(new Error('Audit logs are immutable and cannot be updated'));
});

auditLogSchema.pre('findOneAndUpdate', function(next) {
    next(new Error('Audit logs are immutable and cannot be updated'));
});

auditLogSchema.pre('deleteOne', function(next) {
    next(new Error('Audit logs are immutable and cannot be deleted'));
});

auditLogSchema.pre('findOneAndDelete', function(next) {
    next(new Error('Audit logs are immutable and cannot be deleted'));
});

// Indexes
auditLogSchema.index({ entityType: 1, entityId: 1, timestamp: -1 });
auditLogSchema.index({ userId: 1, timestamp: -1 });
auditLogSchema.index({ timestamp: -1 });
auditLogSchema.index({ action: 1, timestamp: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
