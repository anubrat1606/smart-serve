/**
 * Environment Variable Validator
 * Validates required and optional environment variables on server startup
 * Validates JWT_SECRET length and MongoDB URI format
 */

function validateEnvironment() {
  const required = [
    'MONGO_URL',
    'JWT_SECRET',
    'PORT'
  ];
  
  const optional = [
    'GEMINI_API_KEY',
    'GOOGLE_MAPS_API_KEY',
    'FRONTEND_URL',
    'NODE_ENV',
    'LOG_LEVEL',
    'FIREBASE_PROJECT_ID',
    'FIREBASE_PRIVATE_KEY',
    'FIREBASE_CLIENT_EMAIL'
  ];
  
  const missing = [];
  const warnings = [];
  
  // Check required variables
  for (const key of required) {
    if (!process.env[key]) {
      missing.push(key);
    }
  }
  
  // Validate JWT_SECRET length (minimum 32 characters)
  if (process.env.JWT_SECRET) {
    if (process.env.JWT_SECRET.length < 32) {
      missing.push('JWT_SECRET (must be at least 32 characters)');
    }
  }
  
  // Validate MongoDB URI format
  if (process.env.MONGO_URL) {
    if (!process.env.MONGO_URL.startsWith('mongodb://') && 
        !process.env.MONGO_URL.startsWith('mongodb+srv://')) {
      missing.push('MONGO_URL (invalid format - must start with mongodb:// or mongodb+srv://)');
    }
  }
  
  // Check optional but recommended variables
  for (const key of optional) {
    if (!process.env[key]) {
      warnings.push(key);
    }
  }
  
  // Report results
  if (missing.length > 0) {
    console.error('❌ Missing or invalid required environment variables:');
    missing.forEach(key => console.error(`   - ${key}`));
    console.error('\nPlease check .env.example for reference');
    console.error('Server cannot start without required environment variables\n');
    process.exit(1);
  }
  
  if (warnings.length > 0) {
    console.warn('⚠️  Optional environment variables not set:');
    warnings.forEach(key => console.warn(`   - ${key}`));
    console.warn('Some features may be disabled or use default values\n');
  }
  
  console.log('✅ Environment validation passed\n');
}

module.exports = { validateEnvironment };
