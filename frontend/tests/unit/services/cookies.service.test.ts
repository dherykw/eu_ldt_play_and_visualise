// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import { CookiePolicy } from '../../../src/models/cookiePolicy.model';
import { CustomError, IApiService } from '../../../src/services/api/IApiService';
import {
  createCookiesPolicy,
  getCookies,
  getCookiesPolicybyUserId,
  getUserAcceptedCookies,
  updateCookiesPolicy,
} from '../../../src/services/cookies.service';

jest.mock('../../../src/config/config.const', () => ({
  __esModule: true,
  default: 'https://mocked-api.com',
}));

describe('Cookie Service', () => {
  const mockCookiePolicy: CookiePolicy = {
    user_id: '123',
    acceptance_datetime: new Date(),
    cookie_id: 'mock-cookie-id',
  };

  const mockCookiesData = [
    { name: 'session', value: 'abc123' },
    { name: 'analytics', value: 'xyz789' },
  ];

  let mockApiService: IApiService;

  beforeEach(() => {
    mockApiService = {
      request: jest.fn(),
      getAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      subscribeToSse: jest.fn(),
    };
    jest.clearAllMocks();
  });

  describe('getCookies', () => {
    it('should return cookies data on successful fetch', async () => {
      (mockApiService.request as jest.Mock).mockResolvedValueOnce(mockCookiesData);

      const result = await getCookies(mockApiService);

      expect(mockApiService.request).toHaveBeenCalledWith('cookies', 'GET');
      expect(result).toEqual(mockCookiesData);
    });

    it('should throw an error on failed fetch', async () => {
      (mockApiService.request as jest.Mock).mockRejectedValueOnce(new Error('HTTP error: 500'));

      await expect(getCookies(mockApiService)).rejects.toThrow('HTTP error: 500');
      expect(mockApiService.request).toHaveBeenCalledWith('cookies', 'GET');
    });
  });

  describe('getCookiesPolicybyUserId', () => {
    it('should return true if policy exists (status 200)', async () => {
      (mockApiService.request as jest.Mock).mockResolvedValueOnce({ data: [mockCookiePolicy] });

      const result = await getCookiesPolicybyUserId(mockApiService, '123');

      expect(mockApiService.request).toHaveBeenCalledWith('cookies/cookiePolicy/123', 'GET');
      expect(result).toBe(true);
    });

    it('should return false if policy is an empty array', async () => {
      (mockApiService.request as jest.Mock).mockResolvedValueOnce([]);

      const result = await getCookiesPolicybyUserId(mockApiService, '123');

      expect(mockApiService.request).toHaveBeenCalledWith('cookies/cookiePolicy/123', 'GET');
      expect(result).toBe(false);
    });

    it('should return false if policy does not exist (status 404)', async () => {
      (mockApiService.request as jest.Mock).mockRejectedValueOnce(
        new CustomError('Not Found', '404'),
      );

      const result = await getCookiesPolicybyUserId(mockApiService, '123');

      expect(mockApiService.request).toHaveBeenCalledWith('cookies/cookiePolicy/123', 'GET');
      expect(result).toBe(false);
    });

    it('should return false for unexpected status codes', async () => {
      (mockApiService.request as jest.Mock).mockRejectedValueOnce(
        new CustomError('HTTP error: 500', '500'),
      );

      const result = await getCookiesPolicybyUserId(mockApiService, '123');

      expect(mockApiService.request).toHaveBeenCalledWith('cookies/cookiePolicy/123', 'GET');
      expect(result).toBe(false);
    });

    it('should return false on network error', async () => {
      (mockApiService.request as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

      const result = await getCookiesPolicybyUserId(mockApiService, '123');

      expect(mockApiService.request).toHaveBeenCalledWith('cookies/cookiePolicy/123', 'GET');
      expect(result).toBe(false);
    });
  });

  describe('createCookiesPolicy', () => {
    it('should return created policy data on successful fetch', async () => {
      (mockApiService.request as jest.Mock).mockResolvedValueOnce({ data: mockCookiePolicy });

      const result = await createCookiesPolicy(mockApiService, [mockCookiePolicy]);

      expect(mockApiService.request).toHaveBeenCalledWith('cookies/cookiePolicy', 'POST', {
        body: JSON.stringify([mockCookiePolicy]),
      });
      expect(result).toEqual(mockCookiePolicy);
    });

    it('should throw an error on failed fetch', async () => {
      (mockApiService.request as jest.Mock).mockRejectedValueOnce(new Error('HTTP error: 400'));

      await expect(createCookiesPolicy(mockApiService, [mockCookiePolicy])).rejects.toThrow(
        'HTTP error: 400',
      );
      expect(mockApiService.request).toHaveBeenCalledWith('cookies/cookiePolicy', 'POST', {
        body: JSON.stringify([mockCookiePolicy]),
      });
    });
  });

  describe('getUserAcceptedCookies', () => {
    it('should return array of cookie IDs when policies exist', async () => {
      const mockPolicies = [
        { user_id: '123', acceptance_datetime: new Date(), cookie_id: 'cookie-1' },
        { user_id: '123', acceptance_datetime: new Date(), cookie_id: 'cookie-2' },
      ];
      (mockApiService.request as jest.Mock).mockResolvedValueOnce(mockPolicies);

      const result = await getUserAcceptedCookies(mockApiService, '123');

      expect(mockApiService.request).toHaveBeenCalledWith('cookies/cookiePolicy/123', 'GET');
      expect(result).toEqual(['cookie-1', 'cookie-2']);
    });

    it('should return empty array when no policies exist', async () => {
      (mockApiService.request as jest.Mock).mockResolvedValueOnce([]);

      const result = await getUserAcceptedCookies(mockApiService, '123');

      expect(mockApiService.request).toHaveBeenCalledWith('cookies/cookiePolicy/123', 'GET');
      expect(result).toEqual([]);
    });

    it('should return empty array on error', async () => {
      (mockApiService.request as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

      const result = await getUserAcceptedCookies(mockApiService, '123');

      expect(mockApiService.request).toHaveBeenCalledWith('cookies/cookiePolicy/123', 'GET');
      expect(result).toEqual([]);
    });
  });

  describe('updateCookiesPolicy', () => {
    it('should return updated policy data on successful fetch', async () => {
      (mockApiService.request as jest.Mock).mockResolvedValueOnce({ data: mockCookiePolicy });

      const result = await updateCookiesPolicy(mockApiService, [mockCookiePolicy]);

      expect(mockApiService.request).toHaveBeenCalledWith('cookies/cookiePolicy', 'PUT', {
        body: JSON.stringify([mockCookiePolicy]),
      });
      expect(result).toEqual(mockCookiePolicy);
    });

    it('should throw an error on failed fetch', async () => {
      (mockApiService.request as jest.Mock).mockRejectedValueOnce(new Error('HTTP error: 400'));

      await expect(updateCookiesPolicy(mockApiService, [mockCookiePolicy])).rejects.toThrow(
        'HTTP error: 400',
      );
      expect(mockApiService.request).toHaveBeenCalledWith('cookies/cookiePolicy', 'PUT', {
        body: JSON.stringify([mockCookiePolicy]),
      });
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });
});
