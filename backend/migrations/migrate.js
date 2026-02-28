/**
 * Migration Runner
 * 
 * Usage:
 *   node migrations/migrate.js up   - Run migrations
 *   node migrations/migrate.js down - Rollback migrations
 */

require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

// Connect to MongoDB
async function connect() {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to MongoDB');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
}

// Get all migration files
function getMigrationFiles() {
  const migrationsDir = __dirname;
  const files = fs.readdirSync(migrationsDir)
    .filter(file => file.endsWith('.js') && file !== 'migrate.js')
    .sort();
  return files;
}

// Run migrations
async function runMigrations(direction = 'up') {
  await connect();
  
  const files = getMigrationFiles();
  
  console.log(`\nRunning migrations (${direction})...\n`);
  
  for (const file of files) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`Migration: ${file}`);
    console.log('='.repeat(60));
    
    try {
      const migration = require(path.join(__dirname, file));
      
      if (typeof migration[direction] !== 'function') {
        console.error(`Error: Migration ${file} does not export a ${direction} function`);
        continue;
      }
      
      await migration[direction]();
      console.log(`✓ ${file} completed successfully`);
    } catch (error) {
      console.error(`✗ Error running ${file}:`, error.message);
      console.error(error.stack);
      process.exit(1);
    }
  }
  
  console.log(`\n${'='.repeat(60)}`);
  console.log('All migrations completed successfully!');
  console.log('='.repeat(60));
  
  await mongoose.connection.close();
  process.exit(0);
}

// Main
const direction = process.argv[2] || 'up';

if (!['up', 'down'].includes(direction)) {
  console.error('Usage: node migrate.js [up|down]');
  process.exit(1);
}

runMigrations(direction);
