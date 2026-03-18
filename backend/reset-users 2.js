const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/smartserve';

async function resetUsers() {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Delete all existing users
    const User = mongoose.model('User', new mongoose.Schema({}, { strict: false }));
    await User.deleteMany({});
    console.log('🗑️  Deleted all existing users');

    // Create new users with correct password
    const password = await bcrypt.hash('demo123', 12);

    const users = [
        {
            name: 'Chef Ramesh Kumar', email: 'kitchen1@demo.com', password, role: 'kitchen',
            organization: 'Taj Banquets Kitchen', phone: '+91 98765 43210',
            address: { street: '12 MG Road, Connaught Place', city: 'New Delhi', state: 'Delhi', pincode: '110001' },
            location: { type: 'Point', coordinates: [77.2167, 28.6328] },
        },
        {
            name: 'Priya Sharma', email: 'kitchen2@demo.com', password, role: 'kitchen',
            organization: 'Annapurna Community Kitchen', phone: '+91 87654 32109',
            address: { street: '45 Brigade Road', city: 'Bangalore', state: 'Karnataka', pincode: '560025' },
            location: { type: 'Point', coordinates: [77.6070, 12.9716] },
        },
        {
            name: 'Arun Singh', email: 'ngo1@demo.com', password, role: 'ngo',
            organization: 'Feeding India Foundation', phone: '+91 76543 21098',
            address: { street: '78 Nehru Place', city: 'New Delhi', state: 'Delhi', pincode: '110019' },
            location: { type: 'Point', coordinates: [77.2507, 28.5494] },
            capacity: 500,
        },
        {
            name: 'Meera Patel', email: 'ngo2@demo.com', password, role: 'ngo',
            organization: 'Akshaya Patra NGO', phone: '+91 65432 10987',
            address: { street: '23 Jayanagar 4th Block', city: 'Bangalore', state: 'Karnataka', pincode: '560041' },
            location: { type: 'Point', coordinates: [77.5946, 12.9250] },
            capacity: 800,
        },
        {
            name: 'Government Official', email: 'gov@demo.com', password, role: 'government',
            organization: 'Ministry of Food & Public Distribution', phone: '+91 11 2369 2000',
            address: { street: 'Krishi Bhavan, Dr Rajendra Prasad Road', city: 'New Delhi', state: 'Delhi', pincode: '110001' },
        },
    ];

    await User.insertMany(users);
    console.log('✅ Created 5 demo users with password: demo123');

    await mongoose.disconnect();
    console.log('\n✅ Done! Users reset successfully.');
}

resetUsers().catch(console.error);
