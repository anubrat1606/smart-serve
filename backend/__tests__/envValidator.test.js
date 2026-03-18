/**
 * Unit tests for environment validator
 */

const { validateEnvironment } = require('../utils/envValidator');

describe('Environment Validator', () => {
  let originalEnv;
  let consoleErrorSpy;
  let consoleWarnSpy;
  let consoleLogSpy;
  let processExitSpy;

  beforeEach(() => {
    // Save original environment
    originalEnv = { ...process.env };
    
    // Spy on console methods
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
    consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
    
    // Spy on process.exit
    processExitSpy = jest.spyOn(process, 'exit').mockImplementation();
  });

  afterEach(() => {
    // Restore original environment
    process.env = originalEnv;
    
    // Restore console methods
    consoleErrorSpy.mockRestore();
    consoleWarnSpy.mockRestore();
    consoleLogSpy.mockRestore();
    processExitSpy.mockRestore();
  });

  describe('Required Variables', () => {
    it('should pass validation when all required variables are present', () => {
      process.env.MONGO_URI = 'mongodb://localhost:27017/test';
      process.env.JWT_SECRET = 'this_is_a_very_long_secret_key_with_32_plus_characters';
      process.env.PORT = '5000';

      validateEnvironment();

      expect(processExitSpy).not.toHaveBeenCalled();
      expect(consoleLogSpy).toHaveBeenCalledWith('✅ Environment validation passed\n');
    });

    it('should fail when MONGO_URI is missing', () => {
      delete process.env.MONGO_URI;
      process.env.JWT_SECRET = 'this_is_a_very_long_secret_key_with_32_plus_characters';
      process.env.PORT = '5000';

      validateEnvironment();

      expect(processExitSpy).toHaveBeenCalledWith(1);
      expect(consoleErrorSpy).toHaveBeenCalledWith('❌ Missing or invalid required environment variables:');
      expect(consoleErrorSpy).toHaveBeenCalledWith('   - MONGO_URI');
    });

    it('should fail when JWT_SECRET is missing', () => {
      process.env.MONGO_URI = 'mongodb://localhost:27017/test';
      delete process.env.JWT_SECRET;
      process.env.PORT = '5000';

      validateEnvironment();

      expect(processExitSpy).toHaveBeenCalledWith(1);
      expect(consoleErrorSpy).toHaveBeenCalledWith('   - JWT_SECRET');
    });

    it('should fail when PORT is missing', () => {
      process.env.MONGO_URI = 'mongodb://localhost:27017/test';
      process.env.JWT_SECRET = 'this_is_a_very_long_secret_key_with_32_plus_characters';
      delete process.env.PORT;

      validateEnvironment();

      expect(processExitSpy).toHaveBeenCalledWith(1);
      expect(consoleErrorSpy).toHaveBeenCalledWith('   - PORT');
    });
  });

  describe('JWT_SECRET Validation', () => {
    it('should fail when JWT_SECRET is less than 32 characters', () => {
      process.env.MONGO_URI = 'mongodb://localhost:27017/test';
      process.env.JWT_SECRET = 'short_secret';
      process.env.PORT = '5000';

      validateEnvironment();

      expect(processExitSpy).toHaveBeenCalledWith(1);
      expect(consoleErrorSpy).toHaveBeenCalledWith('   - JWT_SECRET (must be at least 32 characters)');
    });

    it('should pass when JWT_SECRET is exactly 32 characters', () => {
      process.env.MONGO_URI = 'mongodb://localhost:27017/test';
      process.env.JWT_SECRET = '12345678901234567890123456789012'; // exactly 32 chars
      process.env.PORT = '5000';

      validateEnvironment();

      expect(processExitSpy).not.toHaveBeenCalled();
      expect(consoleLogSpy).toHaveBeenCalledWith('✅ Environment validation passed\n');
    });

    it('should pass when JWT_SECRET is more than 32 characters', () => {
      process.env.MONGO_URI = 'mongodb://localhost:27017/test';
      process.env.JWT_SECRET = 'this_is_a_very_long_secret_key_with_more_than_32_characters';
      process.env.PORT = '5000';

      validateEnvironment();

      expect(processExitSpy).not.toHaveBeenCalled();
      expect(consoleLogSpy).toHaveBeenCalledWith('✅ Environment validation passed\n');
    });
  });

  describe('MongoDB URI Format Validation', () => {
    it('should pass with mongodb:// protocol', () => {
      process.env.MONGO_URI = 'mongodb://localhost:27017/test';
      process.env.JWT_SECRET = 'this_is_a_very_long_secret_key_with_32_plus_characters';
      process.env.PORT = '5000';

      validateEnvironment();

      expect(processExitSpy).not.toHaveBeenCalled();
      expect(consoleLogSpy).toHaveBeenCalledWith('✅ Environment validation passed\n');
    });

    it('should pass with mongodb+srv:// protocol', () => {
      process.env.MONGO_URI = 'mongodb+srv://user:pass@cluster.mongodb.net/test';
      process.env.JWT_SECRET = 'this_is_a_very_long_secret_key_with_32_plus_characters';
      process.env.PORT = '5000';

      validateEnvironment();

      expect(processExitSpy).not.toHaveBeenCalled();
      expect(consoleLogSpy).toHaveBeenCalledWith('✅ Environment validation passed\n');
    });

    it('should fail with invalid protocol', () => {
      process.env.MONGO_URI = 'invalid://localhost:27017/test';
      process.env.JWT_SECRET = 'this_is_a_very_long_secret_key_with_32_plus_characters';
      process.env.PORT = '5000';

      validateEnvironment();

      expect(processExitSpy).toHaveBeenCalledWith(1);
      expect(consoleErrorSpy).toHaveBeenCalledWith('   - MONGO_URI (invalid format - must start with mongodb:// or mongodb+srv://)');
    });

    it('should fail with no protocol', () => {
      process.env.MONGO_URI = 'localhost:27017/test';
      process.env.JWT_SECRET = 'this_is_a_very_long_secret_key_with_32_plus_characters';
      process.env.PORT = '5000';

      validateEnvironment();

      expect(processExitSpy).toHaveBeenCalledWith(1);
      expect(consoleErrorSpy).toHaveBeenCalledWith('   - MONGO_URI (invalid format - must start with mongodb:// or mongodb+srv://)');
    });
  });

  describe('Optional Variables', () => {
    it('should warn about missing optional variables', () => {
      process.env.MONGO_URI = 'mongodb://localhost:27017/test';
      process.env.JWT_SECRET = 'this_is_a_very_long_secret_key_with_32_plus_characters';
      process.env.PORT = '5000';
      
      // Remove all optional variables
      delete process.env.GEMINI_API_KEY;
      delete process.env.GOOGLE_MAPS_API_KEY;
      delete process.env.FRONTEND_URL;
      delete process.env.NODE_ENV;
      delete process.env.LOG_LEVEL;
      delete process.env.FIREBASE_PROJECT_ID;
      delete process.env.FIREBASE_PRIVATE_KEY;
      delete process.env.FIREBASE_CLIENT_EMAIL;

      validateEnvironment();

      expect(processExitSpy).not.toHaveBeenCalled();
      expect(consoleWarnSpy).toHaveBeenCalledWith('⚠️  Optional environment variables not set:');
      expect(consoleWarnSpy).toHaveBeenCalledWith('   - GEMINI_API_KEY');
      expect(consoleWarnSpy).toHaveBeenCalledWith('   - GOOGLE_MAPS_API_KEY');
      expect(consoleLogSpy).toHaveBeenCalledWith('✅ Environment validation passed\n');
    });

    it('should not warn when optional variables are present', () => {
      process.env.MONGO_URI = 'mongodb://localhost:27017/test';
      process.env.JWT_SECRET = 'this_is_a_very_long_secret_key_with_32_plus_characters';
      process.env.PORT = '5000';
      process.env.GEMINI_API_KEY = 'test_key';
      process.env.GOOGLE_MAPS_API_KEY = 'test_key';
      process.env.FRONTEND_URL = 'http://localhost:3000';
      process.env.NODE_ENV = 'development';
      process.env.LOG_LEVEL = 'info';
      process.env.FIREBASE_PROJECT_ID = 'test_project';
      process.env.FIREBASE_PRIVATE_KEY = 'test_key';
      process.env.FIREBASE_CLIENT_EMAIL = 'test@test.com';

      validateEnvironment();

      expect(processExitSpy).not.toHaveBeenCalled();
      expect(consoleWarnSpy).not.toHaveBeenCalled();
      expect(consoleLogSpy).toHaveBeenCalledWith('✅ Environment validation passed\n');
    });
  });

  describe('Multiple Validation Errors', () => {
    it('should report all missing/invalid variables at once', () => {
      delete process.env.MONGO_URI;
      process.env.JWT_SECRET = 'short';
      delete process.env.PORT;

      validateEnvironment();

      expect(processExitSpy).toHaveBeenCalledWith(1);
      expect(consoleErrorSpy).toHaveBeenCalledWith('   - MONGO_URI');
      expect(consoleErrorSpy).toHaveBeenCalledWith('   - JWT_SECRET (must be at least 32 characters)');
      expect(consoleErrorSpy).toHaveBeenCalledWith('   - PORT');
    });
  });
});
