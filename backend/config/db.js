const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;
        
        if (!mongoUri) {
            console.error('❌ MONGO_URI environment variable is not set');
            console.error('Available env vars:', Object.keys(process.env).filter(k => k.includes('MONGO')).join(', '));
            process.exit(1);
        }
        
        console.log('🔌 Connecting to MongoDB...');
        const conn = await mongoose.connect(mongoUri);
        console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error(`MongoDB Connection Error: ${error.message}`);
        process.exit(1);
    }
};

module.exports = connectDB;
