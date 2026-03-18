const mongoose = require('mongoose');

/**
 * API Usage Log Model
 * 
 * Tracks external API usage for monitoring, cost control, and debugging.
 * Logs all calls to Gemini AI and Google Maps APIs with:
 * - Request/response metadata
 * - Performance metrics
 * - Error tracking
 * - Token usage (for Gemini)
 * 
 * Requirements: 15.4
 */

const apiUsageLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  apiService: {
    type: String,
    enum: ['gemini', 'google_maps'],
    required: true,
    index: true
  },
  endpoint: {
    type: String,
    required: true
  },
  requestData: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  responseStatus: {
    type: String,
    enum: ['success', 'error', 'rate_limited'],
    required: true,
    index: true
  },
  responseTime: {
    type: Number, // milliseconds
    required: true
  },
  errorMessage: {
    type: String,
    default: null
  },
  tokensUsed: {
    type: Number, // For Gemini API
    default: null
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  }
}, {
  timestamps: true
});

// Compound indexes for common queries
apiUsageLogSchema.index({ userId: 1, timestamp: -1 });
apiUsageLogSchema.index({ apiService: 1, timestamp: -1 });
apiUsageLogSchema.index({ userId: 1, apiService: 1, timestamp: -1 });

// TTL index to automatically delete logs older than 90 days
apiUsageLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 7776000 }); // 90 days

const APIUsageLog = mongoose.model('APIUsageLog', apiUsageLogSchema);

module.exports = APIUsageLog;
