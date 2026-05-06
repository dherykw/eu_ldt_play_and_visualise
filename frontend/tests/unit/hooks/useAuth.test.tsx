// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Anthony Leon
 */
import '@testing-library/jest-dom';
import { renderHook, waitFor } from '@testing-library/react';
import { act } from 'react';
import { useActiveSession } from '../../../src/context/ActiveSessionContext';
import { AppConfigProvider, useAppConfigContext } from '../../../src/context/AppConfigContext';
import UnauthorizedError from '../../../src/exceptions/UnauthorizedException';
import useAuth from '../../../src/hooks/useAuth';
import { CustomError, IApiService } from '../../../src/services/api/IApiService';
import {
  hasSessionEvidence,
  isAuthenticated,
  redirectToLogin,
  refreshTokens,
} from '../../../src/services/auth.service';
import { MOCK_USER } from '../../constants';

jest.mock('../../../src/config/config.const', () => ({
  __esModule: true,
  default: 'https://mocked-api.com',
}));

jest.mock('../../../src/services/auth.service');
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
  subscribeToSse: jest.fn(),
};

// Mock FetchApiService constructor
jest.mock('../../../src/services/api/FetchApiService', () => {
  const mockImplementation = jest.fn().mockImplementation(() => mockApiService);
  return mockImplementation;
});

describe('useAuth', () => {
  const setUser = jest.fn();
  const setExpiredActiveSession = jest.fn();

  beforeEach(() => {
    (useActiveSession as jest.Mock).mockReturnValue({
      user: null,
      setUser,
      setExpiredActiveSession,
    });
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
    (refreshTokens as jest.Mock).mockResolvedValue({ message: 'mockAccessToken' });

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

    await act(async () => {
      jest.advanceTimersByTime(1000 * 60 * 5);
    });

    expect(refreshTokens).toHaveBeenCalledTimes(2);
  });

  test('should call setExpiredActiveSession and stop interval on refreshTokens failure', async () => {
    (isAuthenticated as jest.Mock).mockResolvedValue(MOCK_USER);
    (refreshTokens as jest.Mock)
      .mockResolvedValueOnce({ message: 'mockAccessToken' })
      .mockRejectedValueOnce(new Error('Token refresh failed'));

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AppConfigProvider>{children}</AppConfigProvider>,
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      jest.advanceTimersByTime(1000 * 60 * 5);
    });

    expect(setExpiredActiveSession).toHaveBeenCalledWith(true);
    expect(refreshTokens).toHaveBeenCalledTimes(2);
  });

  test('should handle UnauthorizedError in refreshTokens interval', async () => {
    (isAuthenticated as jest.Mock).mockResolvedValue(MOCK_USER);
    (refreshTokens as jest.Mock)
      .mockResolvedValueOnce({ message: 'mockAccessToken' })
      .mockRejectedValueOnce(new UnauthorizedError('Unauthorized'));

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AppConfigProvider>{children}</AppConfigProvider>,
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      jest.advanceTimersByTime(1000 * 60 * 5);
    });

    expect(setExpiredActiveSession).toHaveBeenCalledWith(true);
    expect(refreshTokens).toHaveBeenCalledTimes(2);
  });

  test('should call redirectToLogin when refreshTokens fails', async () => {
    (refreshTokens as jest.Mock).mockRejectedValueOnce(new Error('Refresh token is missing'));
    (redirectToLogin as jest.Mock).mockImplementation(() => {});

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AppConfigProvider>{children}</AppConfigProvider>,
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(refreshTokens).toHaveBeenCalledWith(mockApiService);
    expect(isAuthenticated).not.toHaveBeenCalled();
    expect(redirectToLogin).toHaveBeenCalledWith(MOCK_API_BASE_URL);
    expect(result.current.user).toBe(null);
  });

  test('should not start interval if initial refreshTokens fails', async () => {
    (refreshTokens as jest.Mock).mockRejectedValue(new Error('Refresh failed'));
    (redirectToLogin as jest.Mock).mockImplementation(() => {});

    const setIntervalSpy = jest.spyOn(globalThis, 'setInterval');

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

  test('should not call redirectToLogin when initial refreshTokens fails with network error', async () => {
    const networkError = new CustomError('Network error', 'NETWORK_ERROR', 'network');
    (refreshTokens as jest.Mock).mockRejectedValue(networkError);
    (redirectToLogin as jest.Mock).mockImplementation(() => {});

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AppConfigProvider>{children}</AppConfigProvider>,
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(refreshTokens).toHaveBeenCalledWith(mockApiService);
    expect(redirectToLogin).not.toHaveBeenCalled();
    expect(result.current.user).toBe(null);
  });

  test('should not call setExpiredActiveSession when interval refreshTokens fails with network error', async () => {
    const networkError = new CustomError('Network error', 'NETWORK_ERROR', 'network');
    (isAuthenticated as jest.Mock).mockResolvedValue(MOCK_USER);
    (refreshTokens as jest.Mock)
      .mockResolvedValueOnce({ message: 'mockAccessToken' })
      .mockRejectedValueOnce(networkError);

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AppConfigProvider>{children}</AppConfigProvider>,
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      jest.advanceTimersByTime(1000 * 60 * 5);
    });

    expect(setExpiredActiveSession).not.toHaveBeenCalled();
    expect(refreshTokens).toHaveBeenCalledTimes(2);
  });

  test('should skip fetch and return user from context when user already exists', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({
      user: MOCK_USER,
      setUser,
      setExpiredActiveSession,
    });

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AppConfigProvider>{children}</AppConfigProvider>,
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.user).toEqual(MOCK_USER);
    expect(refreshTokens).not.toHaveBeenCalled();
    expect(isAuthenticated).not.toHaveBeenCalled();
  });

  test('should not redirect to login when required is false and auth fails', async () => {
    (refreshTokens as jest.Mock).mockRejectedValueOnce(new Error('Refresh failed'));
    (redirectToLogin as jest.Mock).mockImplementation(() => {});

    const { result } = renderHook(() => useAuth({ required: false }), {
      wrapper: ({ children }) => <AppConfigProvider>{children}</AppConfigProvider>,
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(redirectToLogin).not.toHaveBeenCalled();
    expect(result.current.user).toBe(null);
  });

  test('should skip fetch when required is false and user already exists in context', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({
      user: MOCK_USER,
      setUser,
      setExpiredActiveSession,
    });

    const { result } = renderHook(() => useAuth({ required: false }), {
      wrapper: ({ children }) => <AppConfigProvider>{children}</AppConfigProvider>,
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.user).toEqual(MOCK_USER);
    expect(refreshTokens).not.toHaveBeenCalled();
    expect(isAuthenticated).not.toHaveBeenCalled();
  });

  test('should skip fetch when required is false and no session evidence exists', async () => {
    (hasSessionEvidence as jest.Mock).mockReturnValue(false);

    const { result } = renderHook(() => useAuth({ required: false }), {
      wrapper: ({ children }) => <AppConfigProvider>{children}</AppConfigProvider>,
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(refreshTokens).not.toHaveBeenCalled();
    expect(isAuthenticated).not.toHaveBeenCalled();
    expect(result.current.user).toBe(null);
  });

  test('should attempt fetch when required is false and session evidence exists', async () => {
    (hasSessionEvidence as jest.Mock).mockReturnValue(true);
    (refreshTokens as jest.Mock).mockReset().mockResolvedValue({ message: '300000' });
    (isAuthenticated as jest.Mock).mockReset().mockResolvedValue(MOCK_USER);

    const { result } = renderHook(() => useAuth({ required: false }), {
      wrapper: ({ children }) => <AppConfigProvider>{children}</AppConfigProvider>,
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(refreshTokens).toHaveBeenCalledWith(mockApiService);
    expect(isAuthenticated).toHaveBeenCalledWith(mockApiService);
    expect(result.current.user).toEqual(MOCK_USER);
  });

  test('should sync currentUser to null when context user changes', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({
      user: MOCK_USER,
      setUser,
      setExpiredActiveSession,
    });

    const { result, rerender } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AppConfigProvider>{children}</AppConfigProvider>,
    });

    expect(result.current.user).toEqual(MOCK_USER);

    // Simulate user being cleared in context (e.g. logout from another tab)
    (useActiveSession as jest.Mock).mockReturnValue({
      user: null,
      setUser,
      setExpiredActiveSession,
    });

    rerender();

    expect(result.current.user).toBe(null);
  });
});
