import '@testing-library/jest-dom';
import { getLoginUrl, isAuthenticated } from '../../../src/services/auth.service';
import { MOCK_API_URL, MOCK_USER } from '../../constants';
import UnauthorizedError from '../../../src/exceptions/UnauthorizedException';
import { getLoginUrl, isAuthenticated, refreshTokens, logout } from '../../../src/services/auth.service';
import { MOCK_API_URL, MOCK_USER } from '../../constants';

global.fetch = jest.fn();

jest.mock('../../../src/config/config.const', () => ({
  __esModule: true,
  default: 'https://mocked-api.com',
}));

describe('Auth Service', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('isAuthenticated', () => {
    test('should return user if authenticated', async () => {
      const mockUser = MOCK_USER;
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue(mockUser),
      });

      const user = await isAuthenticated();
      expect(user).toEqual(mockUser);
    });

    test('should throw UnauthorizedError if response is 401', async () => {
      (fetch as jest.Mock).mockResolvedValue({ status: 401, ok: false });

      await expect(isAuthenticated()).rejects.toThrow(UnauthorizedError);
    });

    test('should throw an error for non-200 responses', async () => {
      (fetch as jest.Mock).mockResolvedValue({ status: 500, ok: false });

      await expect(isAuthenticated()).rejects.toThrow(Error);
    });
  });

  describe('getLoginUrl', () => {
    test('should return login URL from API', async () => {
      (fetch as jest.Mock).mockResolvedValue({
        text: jest.fn().mockResolvedValue(`${MOCK_API_URL}/login`),
      });

      const url = await getLoginUrl();
      expect(url).toBe(`${MOCK_API_URL}/login`);
    });
  });
    const url = await getLoginUrl();
    expect(url).toBe(`${MOCK_API_URL}/login`);
  });

  test('should refresh tokens successfully', async () => {
    const mockResponse = { message: 'Token refreshed' };
    (fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue(mockResponse),
    });

    const result = await refreshTokens();
    expect(result).toEqual(mockResponse);
  });

  test('should throw an error if refreshTokens response is not ok', async () => {
    (fetch as jest.Mock).mockResolvedValue({ status: 401, ok: false });

    await expect(refreshTokens()).rejects.toThrow('HTTP error: 401');
  });
});

  describe('logout', () => {
    test('should call fetch with the correct URL and options', async () => {
      const mockText = 'Logged out successfully';
      const mockResponse = {
        text: jest.fn().mockResolvedValue(mockText),
      };

      (fetch as jest.Mock).mockResolvedValue(mockResponse);

      const result = await logout();

      expect(fetch).toHaveBeenCalledWith(`${MOCK_API_URL}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
      expect(result).toBe(mockText);
    });
  });
});
