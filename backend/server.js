const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const http = require('http');
const connectDB = require('./config/db');
const { initFirebase } = require('./config/firebase');
const { validateEnvironment } = require('./utils/envValidator');
const logger = require('./services/loggerService');
const requestLogger = require('./middleware/requestLogger');

// Load env vars
dotenv.config();

// Validate environment variables before starting server
validateEnvironment();

// Connect to database
connectDB();

// Initialize Firebase
initFirebase();

const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);

// Socket.io setup
const io = new Server(server, {
    cors: {
        origin: function (origin, callback) {
            const allowedOrigins = [
                'http://localhost:5173',
                'http://127.0.0.1:5173',
                'https://smartserve-nmims.web.app',
                'https://smartserve-nmims.firebaseapp.com',
                process.env.FRONTEND_URL,
            ].filter(Boolean);
            if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') callback(null, true);
            else callback(null, allowedOrigins);
        },
        credentials: true,
    },
});
app.set('io', io);

// Middleware
app.use(cors({
    origin: function (origin, callback) {
        // Allow requests with no origin (mobile apps, curl, etc)
        // In production, restrict to specific domains
        const allowedOrigins = [
            process.env.FRONTEND_URL || 'http://localhost:5173',
            'http://localhost:5173',
            'http://127.0.0.1:5173',
            'https://smartserve-nmims.web.app',
            'https://smartserve-nmims.firebaseapp.com',
        ];
        if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use(requestLogger);

// Static files for uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/kitchen', require('./routes/kitchen'));
app.use('/api/ngo', require('./routes/ngo'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/government', require('./routes/government'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/tracking', require('./routes/tracking'));
app.use('/api/export', require('./routes/export'));
app.use('/api/biogas', require('./routes/biogas'));
app.use('/api/esg', require('./routes/esg'));
app.use('/api/seed', require('./routes/seed')); // Demo data seeding endpoint

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
    // Log the error with full context
    logger.logError('Unhandled error', {
        error: err.message,
        stack: err.stack,
        method: req.method,
        path: req.path,
        userId: req.user?.id,
        userEmail: req.user?.email,
        ip: req.ip || req.connection.remoteAddress
    });
    
    res.status(err.statusCode || 500).json({
        success: false,
        message: err.message || 'Internal Server Error',
    });
});

// Create uploads directory
const fs = require('fs');
if (!fs.existsSync(path.join(__dirname, 'uploads'))) {
    fs.mkdirSync(path.join(__dirname, 'uploads'), { recursive: true });
}

// Socket.io connection handler
io.on('connection', (socket) => {
    logger.info('Socket.io client connected', { socketId: socket.id });

    socket.on('join-user', (userId) => {
        socket.join(`user-${userId}`);
        logger.debug('User joined room', { userId, socketId: socket.id });
    });

    socket.on('join-pickup', (pickupId) => {
        socket.join(`pickup-${pickupId}`);
        logger.debug('User joined pickup room', { pickupId, socketId: socket.id });
    });

    socket.on('leave-pickup', (pickupId) => {
        socket.leave(`pickup-${pickupId}`);
        logger.debug('User left pickup room', { pickupId, socketId: socket.id });
    });

    socket.on('join-tracking', () => {
        socket.join('tracking');
        logger.debug('User joined tracking room', { socketId: socket.id });
    });

    socket.on('disconnect', () => {
        logger.info('Socket.io client disconnected', { socketId: socket.id });
    });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    logger.info(`SmartServe API running on port ${PORT}`);
    logger.info('Socket.io ready for real-time connections');
});

module.exports = { app, server };
