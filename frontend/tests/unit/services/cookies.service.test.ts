import API_URL from '../../../src/config/config.const';
import { CookiePolicy } from '../../../src/models/cookiePolicy.model';
import {
  createCookiesPolicy,
  getCookies,
  getCookiesPolicybyUserId,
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

  let mockFetch: jest.SpyInstance;

  beforeEach(() => {
    if (!global.fetch) {
      global.fetch = jest.fn();
    }
    mockFetch = jest.spyOn(global, 'fetch');
    jest.clearAllMocks();
  });

  afterEach(() => {
    mockFetch.mockRestore();
  });

  describe('getCookies', () => {
    test('should return cookies data on successful fetch', async () => {
      const mockResponse = {
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue({ data: mockCookiesData }),
      };
      mockFetch.mockResolvedValue(mockResponse as unknown as Response);

      const result = await getCookies();

      expect(mockFetch).toHaveBeenCalledWith(`${API_URL}/cookies`, {
        credentials: 'include',
      });
      expect(result).toEqual(mockCookiesData);
    });

    test('should throw an error on failed fetch', async () => {
      const mockResponse = {
        ok: false,
        status: 500,
      };
      mockFetch.mockResolvedValue(mockResponse as unknown as Response);

      await expect(getCookies()).rejects.toThrow('HTTP error: 500');
      expect(mockFetch).toHaveBeenCalledWith(`${API_URL}/cookies`, {
        credentials: 'include',
      });
    });
  });

  describe('getCookiesPolicybyUserId', () => {
    test('should return true if policy exists (status 200)', async () => {
      const mockResponse = {
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue({}),
      };
      mockFetch.mockResolvedValue(mockResponse as unknown as Response);

      const result = await getCookiesPolicybyUserId('123');

      expect(mockFetch).toHaveBeenCalledWith(`${API_URL}/users/cookiePolicy/123`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });
      expect(result).toBe(true);
    });

    test('should return false if policy does not exist (status 404)', async () => {
      const mockResponse = {
        ok: false,
        status: 404,
        json: jest.fn().mockResolvedValue({}),
      };
      mockFetch.mockResolvedValue(mockResponse as unknown as Response);

      const result = await getCookiesPolicybyUserId('123');

      expect(mockFetch).toHaveBeenCalledWith(`${API_URL}/users/cookiePolicy/123`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });
      expect(result).toBe(false);
    });

    test('should return false for unexpected status codes', async () => {
      const mockResponse = {
        ok: false,
        status: 500,
        json: jest.fn().mockResolvedValue({}),
      };
      mockFetch.mockResolvedValue(mockResponse as unknown as Response);

      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      const result = await getCookiesPolicybyUserId('123');

      expect(mockFetch).toHaveBeenCalledWith(`${API_URL}/users/cookiePolicy/123`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });
      expect(result).toBe(false);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Error checking cookies policy:',
        expect.any(Error),
      );

      consoleErrorSpy.mockRestore();
    });

    test('should return false on network error', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'));

      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      const result = await getCookiesPolicybyUserId('123');

      expect(mockFetch).toHaveBeenCalledWith(`${API_URL}/users/cookiePolicy/123`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });
      expect(result).toBe(false);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Error checking cookies policy:',
        expect.any(Error),
      );

      consoleErrorSpy.mockRestore();
    });
  });

  describe('createCookiesPolicy', () => {
    test('should return created policy data on successful fetch', async () => {
      const mockResponse = {
        ok: true,
        status: 201,
        json: jest.fn().mockResolvedValue({ data: mockCookiePolicy }),
      };
      mockFetch.mockResolvedValue(mockResponse as unknown as Response);

      const result = await createCookiesPolicy([mockCookiePolicy]);

      expect(mockFetch).toHaveBeenCalledWith(`${API_URL}/users/cookiePolicy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify([mockCookiePolicy]),
      });
      expect(result).toEqual(mockCookiePolicy);
    });

    test('should throw an error on failed fetch', async () => {
      const mockResponse = {
        ok: false,
        status: 400,
      };
      mockFetch.mockResolvedValue(mockResponse as unknown as Response);

      await expect(createCookiesPolicy([mockCookiePolicy])).rejects.toThrow('HTTP error: 400');
      expect(mockFetch).toHaveBeenCalledWith(`${API_URL}/users/cookiePolicy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify([mockCookiePolicy]),
      });
    });
  });
});
