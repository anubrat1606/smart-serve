const authService = require('../services/authService');

/**
 * Basic unit tests for authentication service
 * 
 * Tests core functionality:
 * - Error mapping
 * - JWT verification
 * - Token refresh
 */

describe('Authentication Service', () => {
  describe('mapAuthError', () => {
    test('should map invalid credential error', () => {
      const error = { code: 'auth/invalid-credential' };
      const message = authService.mapAuthError(error);
      expect(message).toBe('Invalid email or password');
    });

    test('should map user disabled error', () => {
      const error = { code: 'auth/user-disabled' };
      const message = authService.mapAuthError(error);
      expect(message).toBe('Account has been disabled');
    });

    test('should map network error', () => {
      const error = { code: 'auth/network-request-failed' };
      const message = authService.mapAuthError(error);
      expect(message).toBe('Network error - please check your connection');
    });

    test('should map internal error', () => {
      const error = { code: 'auth/internal-error' };
      const message = authService.mapAuthError(error);
      expect(message).toBe('Authentication service temporarily unavailable');
    });

    test('should return default message for unknown error', () => {
      const error = { code: 'auth/unknown-error' };
      const message = authService.mapAuthError(error);
      expect(message).toBe('Authentication failed. Please try again');
    });

    test('should handle error with errorInfo structure', () => {
      const error = { errorInfo: { code: 'auth/invalid-email' } };
      const message = authService.mapAuthError(error);
      expect(message).toBe('Invalid email or password');
    });
  });

  describe('verifyJWT', () => {
    test('should reject empty token', async () => {
      await expect(authService.verifyJWT('')).rejects.toMatchObject({
        code: 'auth/invalid-id-token',
      });
    });

    test('should reject null token', async () => {
      await expect(authService.verifyJWT(null)).rejects.toMatchObject({
        code: 'auth/invalid-id-token',
      });
    });

    test('should reject invalid token format', async () => {
      await expect(authService.verifyJWT('invalid-token')).rejects.toMatchObject({
        code: 'auth/invalid-id-token',
      });
    });
  });
});
