/**
 * Integration test for server startup with environment validation
 */

describe('Server Startup with Environment Validation', () => {
  let originalEnv;

  beforeEach(() => {
    // Save original environment
    originalEnv = { ...process.env };
    
    // Clear require cache to allow re-requiring modules
    jest.resetModules();
  });

  afterEach(() => {
    // Restore original environment
    process.env = originalEnv;
  });

  it('should validate environment before connecting to database', () => {
    // Set valid environment variables
    process.env.MONGO_URI = 'mongodb://localhost:27017/test';
    process.env.JWT_SECRET = 'this_is_a_very_long_secret_key_with_32_plus_characters';
    process.env.PORT = '5000';

    // Mock console methods
    const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
    
    // Require the validator
    const { validateEnvironment } = require('../utils/envValidator');
    
    // Should not throw
    expect(() => validateEnvironment()).not.toThrow();
    
    // Should log success message
    expect(consoleLogSpy).toHaveBeenCalledWith('✅ Environment validation passed\n');
    
    consoleLogSpy.mockRestore();
  });

  it('should prevent server startup with invalid environment', () => {
    // Set invalid JWT_SECRET
    process.env.MONGO_URI = 'mongodb://localhost:27017/test';
    process.env.JWT_SECRET = 'short';
    process.env.PORT = '5000';

    // Mock console and process.exit
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
    const processExitSpy = jest.spyOn(process, 'exit').mockImplementation();
    
    // Require the validator
    const { validateEnvironment } = require('../utils/envValidator');
    
    // Should call process.exit(1)
    validateEnvironment();
    expect(processExitSpy).toHaveBeenCalledWith(1);
    
    consoleErrorSpy.mockRestore();
    processExitSpy.mockRestore();
  });
});
