const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const EmissionFactor = require('./models/EmissionFactor');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/smartserve';

async function verifyEmissionFactors() {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('✅ Connected to MongoDB');

        const count = await EmissionFactor.countDocuments();
        console.log(`\n📊 Total emission factors in database: ${count}`);

        if (count > 0) {
            const defaultFactor = await EmissionFactor.findOne({ isDefault: true });
            const allFactors = await EmissionFactor.find().sort({ factor: -1 });
            
            console.log(`\n⭐ Default factor: ${defaultFactor?.foodType} - ${defaultFactor?.factor} kg CO₂e/kg`);
            console.log(`\n📈 All emission factors (sorted by factor):`);
            allFactors.forEach(f => {
                const icon = f.isDefault ? '⭐' : '  ';
                console.log(`  ${icon} ${f.foodType.padEnd(15)} ${f.factor.toFixed(2)} kg CO₂e/kg (${f.confidence})`);
            });
        } else {
            console.log('\n⚠️  No emission factors found in database');
        }

        await mongoose.disconnect();
        process.exit(0);
    } catch (error) {
        console.error('❌ Verification failed:', error);
        await mongoose.disconnect();
        process.exit(1);
    }
}

verifyEmissionFactors();
