import '@testing-library/jest-dom';
import { renderHook, waitFor } from '@testing-library/react';
import { act } from 'react';
import { NavigateFunction, useNavigate } from 'react-router-dom';
import { useActiveSession } from '../../../src/context/ActiveSessionContext';
import UnauthorizedError from '../../../src/exceptions/UnauthorizedException';
import useAuth from '../../../src/hooks/useAuth';
import { AppConfigProvider, useAppConfigContext } from '../../../src/context/AppConfigContext';
import {
  isAuthenticated,
  redirectToLogin,
  refreshTokens,
} from '../../../src/services/auth.service';
import { IApiService } from '../../../src/services/api/IApiService';
import { MOCK_USER } from '../../constants';

jest.mock('../../../src/config/config.const', () => ({
  __esModule: true,
  default: 'https://mocked-api.com',
}));

jest.mock('../../../src/services/auth.service');
jest.mock('react-router-dom', () => ({
  useNavigate: jest.fn(),
}));
jest.mock('../../../src/context/ActiveSessionContext');
jest.mock('../../../src/context/AppConfigContext', () => ({
  __esModule: true,
  AppConfigProvider: ({ children }: { children: React.ReactNode }) => children,
  useAppConfigContext: jest.fn(),
}));

const MOCK_API_BASE_URL = 'http://localhost:3000/api';

// Mock IApiService
const mockApiService: IApiService = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
};

// Mock FetchApiService constructor
jest.mock('../../../src/services/api/FetchApiService', () => {
  const mockImplementation = jest.fn().mockImplementation(() => mockApiService);
  return mockImplementation;
});

describe('useAuth', () => {
  let navigate: NavigateFunction;
  const setUser = jest.fn();
  const setExpiredActiveSession = jest.fn();

  beforeEach(() => {
    navigate = jest.fn();
    (useNavigate as jest.Mock).mockReturnValue(navigate);
    (useActiveSession as jest.Mock).mockReturnValue({ setUser, setExpiredActiveSession });
    (useAppConfigContext as jest.Mock).mockReturnValue({
      config: { apiBaseUrl: MOCK_API_BASE_URL },
      loading: false,
      error: null,
    });
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  test('should set user, navigate to / and start refresh interval if authenticated', async () => {
    (isAuthenticated as jest.Mock).mockResolvedValue(MOCK_USER);
    (refreshTokens as jest.Mock).mockResolvedValue(undefined);

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AppConfigProvider>{children}</AppConfigProvider>,
    });

    expect(result.current.loading).toBe(true);

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(isAuthenticated).toHaveBeenCalledWith(mockApiService);
    expect(setUser).toHaveBeenCalledWith(MOCK_USER);
    expect(result.current.user).toEqual(MOCK_USER);
    expect(navigate).toHaveBeenCalledWith('/', { replace: true });

    await act(async () => {
      jest.advanceTimersByTime(1000 * 60 * 10);
    });

    expect(refreshTokens).toHaveBeenCalledWith(mockApiService);
  });

  test('should call setExpiredActiveSession and stop interval on refreshTokens failure', async () => {
    (isAuthenticated as jest.Mock).mockResolvedValue(MOCK_USER);
    (refreshTokens as jest.Mock).mockRejectedValue(new Error('Token refresh failed'));

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AppConfigProvider>{children}</AppConfigProvider>,
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      jest.advanceTimersByTime(1000 * 60 * 10);
    });

    expect(setExpiredActiveSession).toHaveBeenCalledWith(true);
    expect(refreshTokens).toHaveBeenCalledWith(mockApiService);
  });

  test('should handle UnauthorizedError in refreshTokens interval', async () => {
    (isAuthenticated as jest.Mock).mockResolvedValue(MOCK_USER);
    (refreshTokens as jest.Mock).mockRejectedValue(new UnauthorizedError('Unauthorized'));

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AppConfigProvider>{children}</AppConfigProvider>,
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      jest.advanceTimersByTime(1000 * 60 * 10);
    });

    expect(setExpiredActiveSession).toHaveBeenCalledWith(true);
    expect(refreshTokens).toHaveBeenCalledWith(mockApiService);
  });

  test('should try to refresh tokens and set user in context if error is not UnauthorizedError', async () => {
    const mockRefreshUser = { ...MOCK_USER, id: 'refreshed-user' };

    (isAuthenticated as jest.Mock)
      .mockRejectedValueOnce(new Error('Some error'))
      .mockResolvedValueOnce(mockRefreshUser);
    (refreshTokens as jest.Mock).mockResolvedValue(undefined);

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AppConfigProvider>{children}</AppConfigProvider>,
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(refreshTokens).toHaveBeenCalledWith(mockApiService);
    expect(isAuthenticated).toHaveBeenCalledWith(mockApiService);
    expect(setUser).toHaveBeenCalledWith(mockRefreshUser);
    expect(result.current.user).toBe(null);
    expect(navigate).toHaveBeenCalledWith('/', { replace: true });
  });

  test('should call redirectToLogin if refreshTokens and isAuthenticated fail after general error', async () => {
    (isAuthenticated as jest.Mock).mockRejectedValue(new Error('Other Error'));
    (refreshTokens as jest.Mock).mockRejectedValue(new Error('Refresh failed'));
    (redirectToLogin as jest.Mock).mockImplementation(() => {});

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AppConfigProvider>{children}</AppConfigProvider>,
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(redirectToLogin).toHaveBeenCalledWith(MOCK_API_BASE_URL);
    expect(result.current.user).toBe(null);
  });

  test('should not start interval if initial authentication fails with UnauthorizedError', async () => {
    (isAuthenticated as jest.Mock).mockRejectedValue(new UnauthorizedError('Unauthorized'));
    (redirectToLogin as jest.Mock).mockImplementation(() => {});

    const setIntervalSpy = jest.spyOn(global, 'setInterval');

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AppConfigProvider>{children}</AppConfigProvider>,
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(setIntervalSpy).not.toHaveBeenCalled();
    expect(redirectToLogin).toHaveBeenCalledWith(MOCK_API_BASE_URL);
    expect(result.current.user).toBe(null);
  });
});
