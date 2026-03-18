/**
 * Fix plain-text / double-hashed passwords in the DB.
 * Finds all users whose password is NOT a valid bcrypt hash and re-hashes them.
 * Run once: node fix-passwords.js
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
dotenv.config();

const MONGO_URI = process.env.MONGO_URL || process.env.MONGO_URI || 'mongodb://localhost:27017/smartserve';

// Minimal schema that bypasses the pre-save hook
const rawUserSchema = new mongoose.Schema({}, { strict: false });
const RawUser = mongoose.model('RawUser', rawUserSchema, 'users');

const DEMO_PASSWORD = 'demo123';
const BCRYPT_PREFIX = /^\$2[aby]\$/;

async function fixPasswords() {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB');

    const users = await RawUser.find({}, { email: 1, password: 1, role: 1 }).lean();
    console.log(`Found ${users.length} users\n`);

    let fixed = 0;
    const newHash = await bcrypt.hash(DEMO_PASSWORD, 12);

    for (const user of users) {
        const isBcrypt = BCRYPT_PREFIX.test(user.password || '');

        if (!isBcrypt) {
            // Plain text — just hash it
            await RawUser.updateOne({ _id: user._id }, { $set: { password: newHash } });
            console.log(`  🔧 Fixed (plain text)  → ${user.email} [${user.role}]`);
            fixed++;
        } else {
            // It's a bcrypt hash — verify it actually matches demo123
            const matches = await bcrypt.compare(DEMO_PASSWORD, user.password);
            if (!matches) {
                // Double-hashed — replace with a fresh single hash
                await RawUser.updateOne({ _id: user._id }, { $set: { password: newHash } });
                console.log(`  🔧 Fixed (double-hash) → ${user.email} [${user.role}]`);
                fixed++;
            } else {
                console.log(`  ✅ OK                  → ${user.email} [${user.role}]`);
            }
        }
    }

    console.log(`\nDone. Fixed ${fixed}/${users.length} users.`);
    await mongoose.disconnect();
    process.exit(0);
}

fixPasswords().catch(err => {
    console.error('❌ Failed:', err);
    process.exit(1);
});
