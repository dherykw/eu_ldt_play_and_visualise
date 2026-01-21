// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Anthony Leon
 */
import '@testing-library/jest-dom';
import UnauthorizedError from '../../../src/exceptions/UnauthorizedException';
import {
  isAuthenticated,
  logout,
  refreshTokens,
  redirectToLogin,
  buildAuthRequestOptions,
} from '../../../src/services/auth.service';
import { IApiService } from '../../../src/services/api/IApiService';
import { MOCK_USER } from '../../constants';

const TEST_ACCESS_TOKEN = `test-access-token-${Date.now()}`;

const createMockJWT = (isExpired: boolean = false): string => {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const expiresInSeconds = isExpired ? -3600 : 3600;
  const payload = btoa(
    JSON.stringify({
      exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
      sub: 'test-user',
    }),
  );
  const signature = btoa('mock-signature');
  return `${header}.${payload}.${signature}`;
};

const mockApiService: IApiService = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
  subscribeToSse: jest.fn(),
};

describe('Auth Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    sessionStorage.clear();
  });

  describe('isAuthenticated', () => {
    it('should return user if authenticated', async () => {
      const mockUser = MOCK_USER;
      (mockApiService.request as jest.Mock).mockResolvedValueOnce(mockUser);

      const user = await isAuthenticated(mockApiService);
      expect(user).toEqual(mockUser);
      expect(mockApiService.request).toHaveBeenCalledWith('/getUser', 'GET', {
        credentials: 'include',
      });
    });

    it('should throw UnauthorizedError if response is 401', async () => {
      (mockApiService.request as jest.Mock).mockRejectedValueOnce(new UnauthorizedError());

      await expect(isAuthenticated(mockApiService)).rejects.toThrow(UnauthorizedError);
    });

    it('should throw an error for non-200 responses', async () => {
      (mockApiService.request as jest.Mock).mockRejectedValueOnce(new Error('HTTP error: 500'));

      await expect(isAuthenticated(mockApiService)).rejects.toThrow('HTTP error: 500');
    });
  });

  describe('refreshTokens', () => {
    it('should throw an error if refreshTokens response is not ok', async () => {
      (mockApiService.request as jest.Mock).mockRejectedValueOnce(new Error('HTTP error: 401'));

      await expect(refreshTokens(mockApiService)).rejects.toThrow('HTTP error: 401');
    });
  });

  describe('logout', () => {
    it('should call request with the correct URL and options and return text response', async () => {
      const mockText = 'Logged out successfully';
      (mockApiService.request as jest.Mock).mockResolvedValueOnce(mockText);

      const result = await logout(mockApiService);

      expect(mockApiService.request).toHaveBeenCalledWith('/auth/logout', 'POST', {
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });
      expect(result).toBe(mockText);
    });

    it('should remove token from sessionStorage', async () => {
      const mockText = 'Logged out successfully';
      sessionStorage.setItem(
        'token',
        JSON.stringify({ access_token: 'test', refresh_token: 'test' }),
      );
      (mockApiService.request as jest.Mock).mockResolvedValueOnce(mockText);

      await logout(mockApiService);

      expect(sessionStorage.getItem('token')).toBeNull();
    });

    it('should handle request rejection', async () => {
      (mockApiService.request as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

      await expect(logout(mockApiService)).rejects.toThrow('Network error');
    });

    it('should return response text even when response is not ok', async () => {
      const mockText = 'Server error';
      (mockApiService.request as jest.Mock).mockResolvedValueOnce(mockText);

      const result = await logout(mockApiService);
      expect(result).toBe(mockText);
    });

    it('should handle text() method rejection', async () => {
      const mockError = new Error('Failed to read response');
      (mockApiService.request as jest.Mock).mockRejectedValueOnce(mockError);

      await expect(logout(mockApiService)).rejects.toThrow('Failed to read response');
    });
  });

  describe('redirectToLogin', () => {
    const originalLocation = globalThis.location;

    beforeAll(() => {
      Object.defineProperty(globalThis, 'location', {
        configurable: true,
        value: { href: '' },
      });
    });

    afterAll(() => {
      Object.defineProperty(globalThis, 'location', {
        configurable: true,
        value: originalLocation,
      });
    });

    it('should redirect to the login URL with the provided apiBaseUrl', () => {
      const mockApiBaseUrl = 'http://localhost:8080/api';
      redirectToLogin(mockApiBaseUrl);
      expect(globalThis.location.href).toBe(`${mockApiBaseUrl}/auth/login-url`);
    });
  });

  describe('buildAuthRequestOptions', () => {
    it('should return request options with credentials when no tokens are stored', () => {
      const mockStorage = {
        getItem: jest.fn().mockReturnValue(null),
      } as unknown as Storage;

      const result = buildAuthRequestOptions(mockStorage);

      expect(result).toEqual({
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
        credentials: 'include',
      });
      expect(mockStorage.getItem).toHaveBeenCalledWith('token');
    });

    it('should return request options with refresh_token cookie when valid JWT token is stored', () => {
      const validJWT = createMockJWT();
      const idToken = createMockJWT();
      const mockTokens = {
        refresh_token: validJWT,
        id_token: idToken,
      };
      const mockStorage = {
        getItem: jest.fn().mockReturnValue(JSON.stringify(mockTokens)),
      } as unknown as Storage;

      const result = buildAuthRequestOptions(mockStorage);

      expect(result).toEqual({
        headers: {
          'Content-Type': 'application/json',
          Cookie: `refresh_token=${validJWT}; id_token=${idToken}`,
        },
        body: JSON.stringify({}),
      });
      expect(mockStorage.getItem).toHaveBeenCalledWith('token');
    });

    it('should return credentials when token data is invalid JSON', () => {
      const mockStorage = {
        getItem: jest.fn().mockReturnValue('invalid-json'),
      } as unknown as Storage;

      expect(() => buildAuthRequestOptions(mockStorage)).toThrow();
    });

    it('should return credentials when only refresh_token is missing', () => {
      const mockTokens = {
        access_token: TEST_ACCESS_TOKEN,
      };
      const mockStorage = {
        getItem: jest.fn().mockReturnValue(JSON.stringify(mockTokens)),
      } as unknown as Storage;

      const result = buildAuthRequestOptions(mockStorage);

      expect(result).toEqual({
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
        credentials: 'include',
      });
    });

    it('should return credentials when refresh_token is expired', () => {
      const expiredJWT = createMockJWT(true);
      const mockTokens = {
        refresh_token: expiredJWT,
      };
      const mockStorage = {
        getItem: jest.fn().mockReturnValue(JSON.stringify(mockTokens)),
      } as unknown as Storage;

      const result = buildAuthRequestOptions(mockStorage);

      expect(result).toEqual({
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
        credentials: 'include',
      });
    });

    it('should return credentials when refresh_token is invalid JWT', () => {
      const mockTokens = {
        refresh_token: 'invalid-jwt-format',
      };
      const mockStorage = {
        getItem: jest.fn().mockReturnValue(JSON.stringify(mockTokens)),
      } as unknown as Storage;

      const result = buildAuthRequestOptions(mockStorage);

      expect(result).toEqual({
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
        credentials: 'include',
      });
    });

    it('should preserve additional headers when adding Cookie header', () => {
      const validJWT = createMockJWT();
      const idToken = createMockJWT();
      const mockTokens = {
        refresh_token: validJWT,
        id_token: idToken,
      };
      const mockStorage = {
        getItem: jest.fn().mockReturnValue(JSON.stringify(mockTokens)),
      } as unknown as Storage;

      const result = buildAuthRequestOptions(mockStorage);

      expect(result.headers).toHaveProperty('Content-Type', 'application/json');
      expect(result.headers).toHaveProperty(
        'Cookie',
        `refresh_token=${validJWT}; id_token=${idToken}`,
      );
    });
  });
});
