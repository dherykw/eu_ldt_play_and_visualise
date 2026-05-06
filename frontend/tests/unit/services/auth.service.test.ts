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
import { IApiService } from '../../../src/services/api/IApiService';
import {
  buildAuthRequestOptions,
  hasSessionEvidence,
  isAuthenticated,
  logout,
  redirectToLogin,
  refreshTokens,
} from '../../../src/services/auth.service';
import { MOCK_USER } from '../../constants';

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

    it('should remove token from sessionStorage when request fails', async () => {
      const mockRefreshToken = createMockJWT();
      const mockIdToken = createMockJWT();
      sessionStorage.setItem(
        'token',
        JSON.stringify({ refresh_token: mockRefreshToken, id_token: mockIdToken }),
      );
      (mockApiService.request as jest.Mock).mockRejectedValueOnce(new Error('HTTP error: 401'));

      await expect(refreshTokens(mockApiService)).rejects.toThrow('HTTP error: 401');
      expect(sessionStorage.getItem('token')).toBeNull();
    });

    it('should save tokens to sessionStorage when request succeeds', async () => {
      const mockRefreshToken = createMockJWT();
      const mockIdToken = createMockJWT();
      const mockResponse = {
        message: 'Token refreshed',
        refresh_token: mockRefreshToken,
        id_token: mockIdToken,
      };
      (mockApiService.request as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await refreshTokens(mockApiService);

      expect(result.message).toBe('Token refreshed');
      const storedToken = sessionStorage.getItem('token');
      expect(storedToken).not.toBeNull();
      expect(JSON.parse(storedToken!)).toEqual({
        refresh_token: mockRefreshToken,
        id_token: mockIdToken,
      });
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
      const mockRefreshToken = createMockJWT();
      sessionStorage.setItem(
        'token',
        JSON.stringify({ access_token: createMockJWT(), refresh_token: mockRefreshToken }),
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

  describe('hasSessionEvidence', () => {
    it('should return false when neither token nor auth_callback exist in sessionStorage', () => {
      expect(hasSessionEvidence()).toBe(false);
    });

    it('should return true when token exists in sessionStorage', () => {
      sessionStorage.setItem('token', JSON.stringify({ refresh_token: 'test' }));
      expect(hasSessionEvidence()).toBe(true);
    });

    it('should return true when auth_callback exists in sessionStorage', () => {
      sessionStorage.setItem('auth_callback', 'true');
      expect(hasSessionEvidence()).toBe(true);
    });

    it('should return true when both token and auth_callback exist', () => {
      sessionStorage.setItem('token', JSON.stringify({ refresh_token: 'test' }));
      sessionStorage.setItem('auth_callback', 'true');
      expect(hasSessionEvidence()).toBe(true);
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
    const baseHeaders = { 'Content-Type': 'application/json' };
    const baseRequestOptions = {
      headers: baseHeaders,
      body: JSON.stringify({}),
    };
    const credentialsRequestOptions = {
      ...baseRequestOptions,
      credentials: 'include' as const,
    };

    const createMockStorage = (tokenData: string | null) =>
      ({
        getItem: jest.fn().mockReturnValue(tokenData),
      }) as unknown as Storage;

    it('should return request options with credentials when no tokens are stored', () => {
      const mockStorage = createMockStorage(null);

      const result = buildAuthRequestOptions(mockStorage);

      expect(result).toEqual(credentialsRequestOptions);
      expect(mockStorage.getItem).toHaveBeenCalledWith('token');
    });

    it('should handle gracefully when sessionStorage is null or undefined', () => {
      const result = buildAuthRequestOptions(null as unknown as Storage);

      expect(result).toEqual(credentialsRequestOptions);
    });

    it('should return request options with refresh_token Authorization header when valid JWT token is stored', () => {
      const validJWT = createMockJWT();
      const idToken = createMockJWT();
      const mockTokens = {
        refresh_token: validJWT,
        id_token: idToken,
      };
      const mockStorage = createMockStorage(JSON.stringify(mockTokens));

      const result = buildAuthRequestOptions(mockStorage);

      expect(result).toEqual({
        headers: {
          ...baseHeaders,
          Authorization: `refresh_token=${validJWT}; id_token=${idToken}`,
        },
        body: JSON.stringify({}),
        credentials: 'include' as const,
      });
      expect(mockStorage.getItem).toHaveBeenCalledWith('token');
    });

    it('should return credentials when token data is invalid JSON', () => {
      const mockStorage = createMockStorage('invalid-json');

      const result = buildAuthRequestOptions(mockStorage);

      expect(result).toEqual(credentialsRequestOptions);
    });

    it('should return credentials when only refresh_token is missing', () => {
      const mockTokens = {
        access_token: createMockJWT(),
      };
      const mockStorage = createMockStorage(JSON.stringify(mockTokens));

      const result = buildAuthRequestOptions(mockStorage);

      expect(result).toEqual(credentialsRequestOptions);
    });

    it('should preserve additional headers when adding Authorization header', () => {
      const validJWT = createMockJWT();
      const idToken = createMockJWT();
      const mockTokens = {
        refresh_token: validJWT,
        id_token: idToken,
      };
      const mockStorage = createMockStorage(JSON.stringify(mockTokens));

      const result = buildAuthRequestOptions(mockStorage);

      expect(result.headers).toHaveProperty('Content-Type', 'application/json');
      expect(result.headers).toHaveProperty(
        'Authorization',
        `refresh_token=${validJWT}; id_token=${idToken}`,
      );
    });
  });
});
