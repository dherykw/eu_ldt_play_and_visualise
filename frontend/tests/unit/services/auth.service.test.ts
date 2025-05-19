// import '@testing-library/jest-dom';
// import UnauthorizedError from '../../../src/exceptions/UnauthorizedException';
// import {
//   getLoginUrl,
//   isAuthenticated,
//   logout,
//   refreshTokens,
// } from '../../../src/services/auth.service';
// import { MOCK_API_URL, MOCK_USER } from '../../constants';

// global.fetch = jest.fn();

// jest.mock('../../../src/config/config.const', () => ({
//   __esModule: true,
//   default: 'https://mocked-api.com',
// }));

// describe('Auth Service', () => {
//   afterEach(() => {
//     jest.clearAllMocks();
//   });

//   describe('isAuthenticated', () => {
//     test('should return user if authenticated', async () => {
//       const mockUser = MOCK_USER;
//       (fetch as jest.Mock).mockResolvedValue({
//         ok: true,
//         json: jest.fn().mockResolvedValue(mockUser),
//       });

//       const user = await isAuthenticated();
//       expect(user).toEqual(mockUser);
//     });

//     test('should throw UnauthorizedError if response is 401', async () => {
//       (fetch as jest.Mock).mockResolvedValue({ status: 401, ok: false });

//       await expect(isAuthenticated()).rejects.toThrow(UnauthorizedError);
//     });

//     test('should throw an error for non-200 responses', async () => {
//       (fetch as jest.Mock).mockResolvedValue({ status: 500, ok: false });

//       await expect(isAuthenticated()).rejects.toThrow(Error);
//     });
//   });

//   describe('getLoginUrl', () => {
//     test('should return login URL from API', async () => {
//       const mockResponse = { loginUrl: `${MOCK_API_URL}/login` };
//       (fetch as jest.Mock).mockResolvedValue({
//         ok: true,
//         json: jest.fn().mockResolvedValue(mockResponse),
//       });

//       const url = await getLoginUrl();
//       expect(url).toBe(`${MOCK_API_URL}/login`);
//       expect(fetch).toHaveBeenCalledWith(`${MOCK_API_URL}/auth/login-url`, {
//         credentials: 'include',
//       });
//     });

//     test('should throw an error if response is not ok', async () => {
//       (fetch as jest.Mock).mockResolvedValue({ status: 500, ok: false });

//       await expect(getLoginUrl()).rejects.toThrow('Error 500: Could not obtain authentication URL');
//     });

//     test('should throw an error if loginUrl is invalid', async () => {
//       (fetch as jest.Mock).mockResolvedValue({
//         ok: true,
//         json: jest.fn().mockResolvedValue({}),
//       });

//       await expect(getLoginUrl()).rejects.toThrow('Invalid response: loginUrl not found');
//     });
//   });

//   describe('refreshTokens', () => {
//     test('should refresh tokens successfully', async () => {
//       const mockResponse = { message: 'Token refreshed' };
//       (fetch as jest.Mock).mockResolvedValue({
//         ok: true,
//         json: jest.fn().mockResolvedValue(mockResponse),
//       });

//       const result = await refreshTokens();
//       expect(result).toEqual(mockResponse);
//     });

//     test('should throw an error if refreshTokens response is not ok', async () => {
//       (fetch as jest.Mock).mockResolvedValue({ status: 401, ok: false });

//       await expect(refreshTokens()).rejects.toThrow('HTTP error: 401');
//     });
//   });

//   describe('logout', () => {
//     test('should call fetch with the correct URL and options', async () => {
//       const mockText = 'Logged out successfully';
//       const mockResponse = {
//         text: jest.fn().mockResolvedValue(mockText),
//       };

//       (fetch as jest.Mock).mockResolvedValue(mockResponse);

//       const result = await logout();

//       expect(fetch).toHaveBeenCalledWith(`${MOCK_API_URL}/auth/logout`, {
//         method: 'POST',
//         credentials: 'include',
//       });
//       expect(result).toBe(mockText);
//     });
//   });
// });

// import '@testing-library/jest-dom';
// import UnauthorizedError from '../../../src/exceptions/UnauthorizedException';
// import {
//   getLoginUrl,
//   isAuthenticated,
//   logout,
//   refreshTokens,
// } from '../../../src/services/auth.service';
// import { MOCK_API_URL, MOCK_USER } from '../../constants';

// global.fetch = jest.fn();

// jest.mock('../../../src/config/config.const', () => ({
//   __esModule: true,
//   default: 'https://mocked-api.com',
// }));

// describe('Auth Service', () => {
//   afterEach(() => {
//     jest.clearAllMocks();
//   });

//   describe('isAuthenticated', () => {
//     test('should return user if authenticated', async () => {
//       const mockUser = MOCK_USER;
//       (fetch as jest.Mock).mockResolvedValue({
//         ok: true,
//         status: 200,
//         json: jest.fn().mockResolvedValue(mockUser),
//       });

//       const user = await isAuthenticated();
//       expect(user).toEqual(mockUser);
//     });

//     test('should throw UnauthorizedError if response is 401', async () => {
//       (fetch as jest.Mock).mockResolvedValue({ status: 401, ok: false });

//       await expect(isAuthenticated()).rejects.toThrow(UnauthorizedError);
//     });

//     test('should throw an error for non-200 responses', async () => {
//       (fetch as jest.Mock).mockResolvedValue({ status: 500, ok: false });

//       await expect(isAuthenticated()).rejects.toThrow('HTTP error: 500');
//     });
//   });

//   describe('getLoginUrl', () => {
//     test('should return login URL from API', async () => {
//       const mockResponse = { loginUrl: `${MOCK_API_URL}/login` };
//       (fetch as jest.Mock).mockResolvedValue({
//         ok: true,
//         status: 200,
//         json: jest.fn().mockResolvedValue(mockResponse),
//       });

//       const url = await getLoginUrl();
//       expect(url).toBe(`${MOCK_API_URL}/login`);
//       expect(fetch).toHaveBeenCalledWith(`${MOCK_API_URL}/auth/login-url`, {
//         credentials: 'include',
//       });
//     });

//     test('should throw an error if response is not ok', async () => {
//       (fetch as jest.Mock).mockResolvedValue({ status: 500, ok: false });
//       // eslint-disable-next-line max-len
//       await expect(getLoginUrl()).rejects.toThrow('Error 500: Could not obtain authentication URL');
//     });

//     test('should throw an error if loginUrl is invalid', async () => {
//       (fetch as jest.Mock).mockResolvedValue({
//         ok: true,
//         status: 200,
//         json: jest.fn().mockResolvedValue({}),
//       });

//       await expect(getLoginUrl()).rejects.toThrow('Invalid response: loginUrl not found');
//     });

//     test('should throw an error if loginUrl is empty', async () => {
//       (fetch as jest.Mock).mockResolvedValue({
//         ok: true,
//         status: 200,
//         json: jest.fn().mockResolvedValue({ loginUrl: '' }),
//       });

//       await expect(getLoginUrl()).rejects.toThrow('Invalid response: loginUrl not found');
//     });
//   });

//   describe('refreshTokens', () => {
//     test('should refresh tokens successfully', async () => {
//       const mockResponse = { message: 'Token refreshed' };
//       (fetch as jest.Mock).mockResolvedValue({
//         ok: true,
//         status: 200,
//         json: jest.fn().mockResolvedValue(mockResponse),
//       });

//       const result = await refreshTokens();
//       expect(result).toEqual(mockResponse);
//     });

//     test('should throw an error if refreshTokens response is not ok', async () => {
//       (fetch as jest.Mock).mockResolvedValue({ status: 401, ok: false });

//       await expect(refreshTokens()).rejects.toThrow('HTTP error: 401');
//     });
//   });

//   describe('logout', () => {
//     test('should call fetch with the correct URL and options', async () => {
//       const mockText = 'Logged out successfully';
//       (fetch as jest.Mock).mockResolvedValue({
//         ok: true,
//         status: 200,
//         text: jest.fn().mockResolvedValue(mockText),
//       });

//       const result = await logout();

//       expect(fetch).toHaveBeenCalledWith(`${MOCK_API_URL}/auth/logout`, {
//         method: 'POST',
//         credentials: 'include',
//       });
//       expect(result).toBe(mockText);
//     });

//     test('should handle fetch failure', async () => {
//       (fetch as jest.Mock).mockRejectedValue(new Error('Network error'));

//       await expect(logout()).rejects.toThrow('Network error');
//     });

//     test('should handle non-ok response', async () => {
//       const mockText = 'Server error';
//       (fetch as jest.Mock).mockResolvedValue({
//         ok: false,
//         status: 500,
//         text: jest.fn().mockResolvedValue(mockText),
//       });

//       const result = await logout();
//       expect(result).toBe(mockText);
//     });
//   });
// });

import '@testing-library/jest-dom';
import UnauthorizedError from '../../../src/exceptions/UnauthorizedException';
import {
  getLoginUrl,
  isAuthenticated,
  logout,
  refreshTokens,
} from '../../../src/services/auth.service';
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
        status: 200,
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

      await expect(isAuthenticated()).rejects.toThrow('HTTP error: 500');
    });
  });

  describe('getLoginUrl', () => {
    test('should return login URL from API', async () => {
      const mockResponse = { loginUrl: `${MOCK_API_URL}/login` };
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue(mockResponse),
      });

      const url = await getLoginUrl();
      expect(url).toBe(`${MOCK_API_URL}/login`);
      expect(fetch).toHaveBeenCalledWith(`${MOCK_API_URL}/auth/login-url`, {
        credentials: 'include',
      });
    });

    test('should throw an error if response is not ok', async () => {
      (fetch as jest.Mock).mockResolvedValue({ status: 500, ok: false });
      // eslint-disable-next-line max-len
      await expect(getLoginUrl()).rejects.toThrow('Error 500: Could not obtain authentication URL');
    });

    test('should throw an error if loginUrl is invalid', async () => {
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue({}),
      });

      await expect(getLoginUrl()).rejects.toThrow('Invalid response: loginUrl not found');
    });

    test('should throw an error if loginUrl is empty', async () => {
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue({ loginUrl: '' }),
      });

      await expect(getLoginUrl()).rejects.toThrow('Invalid response: loginUrl not found');
    });
  });

  describe('refreshTokens', () => {
    test('should refresh tokens successfully and return JSON response', async () => {
      const mockResponse = { message: 'Token refreshed' };
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue(mockResponse),
      });

      const result = await refreshTokens();
      expect(result).toEqual(mockResponse);
      expect(fetch).toHaveBeenCalledWith('https://mocked-api.com/auth/refresh-token', {
        method: 'POST',
        credentials: 'include',
      });
    });

    test('should throw an error if refreshTokens response is not ok', async () => {
      (fetch as jest.Mock).mockResolvedValue({ status: 401, ok: false });

      await expect(refreshTokens()).rejects.toThrow('HTTP error: 401');
    });
  });

  describe('logout', () => {
    test('should call fetch with the correct URL and options and return text response', async () => {
      const mockText = 'Logged out successfully';
      const mockFetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        text: jest.fn().mockResolvedValue(mockText),
      });
      global.fetch = mockFetch;

      const result = await logout();

      expect(mockFetch).toHaveBeenCalledWith('https://mocked-api.com/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
      expect(result).toBe(mockText);
    });

    test('should handle fetch rejection', async () => {
      const mockFetch = jest.fn().mockRejectedValue(new Error('Network error'));
      global.fetch = mockFetch;

      await expect(logout()).rejects.toThrow('Network error');
    });

    test('should return response text even when response is not ok', async () => {
      const mockText = 'Server error';
      const mockFetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 500,
        text: jest.fn().mockResolvedValue(mockText),
      });
      global.fetch = mockFetch;

      const result = await logout();
      expect(result).toBe(mockText);
    });

    test('should handle text() method rejection', async () => {
      const mockError = new Error('Failed to read response');
      const mockFetch = jest.fn().mockResolvedValue({
        ok: true,
        text: jest.fn().mockRejectedValue(mockError),
      });
      global.fetch = mockFetch;

      await expect(logout()).rejects.toThrow('Failed to read response');
    });
  });
});
