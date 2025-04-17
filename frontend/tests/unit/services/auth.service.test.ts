import '@testing-library/jest-dom';
import UnauthorizedError from '../../../src/exceptions/UnauthorizedException';
import { getLoginUrl, isAuthenticated, refreshTokens } from '../../../src/services/auth.service';
import { MOCK_API_URL, MOCK_USER } from '../../constants';

global.fetch = jest.fn();

describe('Auth Service', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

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

  test('should return login URL from API', async () => {
    (fetch as jest.Mock).mockResolvedValue({
      text: jest.fn().mockResolvedValue(`${MOCK_API_URL}/login`),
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
