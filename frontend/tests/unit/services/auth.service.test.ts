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

    it('should return message when request succeeds', async () => {
      const mockResponse = {
        message: 'Token refreshed',
      };
      (mockApiService.request as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await refreshTokens(mockApiService);

      expect(result.message).toBe('Token refreshed');
      expect(mockApiService.request).toHaveBeenCalledWith('/auth/refresh-token', 'POST', {
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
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
    it('should return request options with credentials', () => {
      const result = buildAuthRequestOptions();

      expect(result).toEqual({
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
        credentials: 'include',
      });
    });
  });
});
