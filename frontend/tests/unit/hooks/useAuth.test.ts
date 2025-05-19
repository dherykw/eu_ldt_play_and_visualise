import '@testing-library/jest-dom';
import { renderHook, waitFor } from '@testing-library/react';
import { act } from 'react';
import { NavigateFunction, useNavigate } from 'react-router-dom';
import { useActiveSession } from '../../../src/context/ActiveSessionContext';
import UnauthorizedError from '../../../src/exceptions/UnauthorizedException';
import useAuth from '../../../src/hooks/useAuth';
import { getLoginUrl, isAuthenticated, refreshTokens } from '../../../src/services/auth.service';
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

describe('useAuth', () => {
  let navigate: NavigateFunction;
  const setUser = jest.fn();
  const setExpiredActiveSession = jest.fn();

  beforeEach(() => {
    navigate = jest.fn();
    (useNavigate as jest.Mock).mockReturnValue(navigate);
    (useActiveSession as jest.Mock).mockReturnValue({ setUser, setExpiredActiveSession });
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  test('should set user, navigate to / and start refresh interval if authenticated', async () => {
    (isAuthenticated as jest.Mock).mockResolvedValue(MOCK_USER);
    (refreshTokens as jest.Mock).mockResolvedValue(undefined);

    const { result } = renderHook(() => useAuth());

    expect(result.current.loading).toBe(true);

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(setUser).toHaveBeenCalledWith(MOCK_USER);
    expect(result.current.user).toEqual(MOCK_USER);
    expect(navigate).toHaveBeenCalledWith('/', { replace: true });

    await act(async () => {
      jest.advanceTimersByTime(1000 * 60 * 10);
    });

    expect(refreshTokens).toHaveBeenCalled();
  });

  test('should call setExpiredActiveSession and stop interval on refreshTokens failure', async () => {
    (isAuthenticated as jest.Mock).mockResolvedValue(MOCK_USER);
    (refreshTokens as jest.Mock).mockRejectedValue(new Error('Token refresh failed'));

    const { result } = renderHook(() => useAuth());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      jest.advanceTimersByTime(1000 * 60 * 10);
    });

    expect(setExpiredActiveSession).toHaveBeenCalledWith(true);
    expect(refreshTokens).toHaveBeenCalled();
  });

  test('should handle UnauthorizedError in refreshTokens interval', async () => {
    (isAuthenticated as jest.Mock).mockResolvedValue(MOCK_USER);
    (refreshTokens as jest.Mock).mockRejectedValue(new UnauthorizedError('Unauthorized'));

    const { result } = renderHook(() => useAuth());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      jest.advanceTimersByTime(1000 * 60 * 10);
    });

    expect(setExpiredActiveSession).toHaveBeenCalledWith(true);
    expect(refreshTokens).toHaveBeenCalled();
  });

  test('should try to refresh tokens and set user in context if error is not UnauthorizedError', async () => {
    const mockRefreshUser = { ...MOCK_USER, id: 'refreshed-user' };

    (isAuthenticated as jest.Mock)
      .mockRejectedValueOnce(new Error('Some error'))
      .mockResolvedValueOnce(mockRefreshUser);
    (refreshTokens as jest.Mock).mockResolvedValue(undefined);

    const { result } = renderHook(() => useAuth());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(refreshTokens).toHaveBeenCalled();
    expect(setUser).toHaveBeenCalledWith(mockRefreshUser);
    expect(result.current.user).toBe(null);
    expect(navigate).toHaveBeenCalledWith('/', { replace: true });
  });

  test('should redirect to login url if refreshTokens and isAuthenticated fail after general error', async () => {
    const mockLoginUrl = 'https://login.example.com';
    (isAuthenticated as jest.Mock).mockRejectedValue(new Error('Other Error'));
    (refreshTokens as jest.Mock).mockRejectedValue(new Error('Refresh failed'));
    (getLoginUrl as jest.Mock).mockResolvedValue(mockLoginUrl);

    Object.defineProperty(window, 'location', {
      value: { href: '' },
      writable: true,
    });

    const { result } = renderHook(() => useAuth());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(getLoginUrl).toHaveBeenCalled();
    expect(window.location.href).toBe(mockLoginUrl);
  });

  test('should not handle UnauthorizedError specially, just skip to finally block', async () => {
    (isAuthenticated as jest.Mock).mockRejectedValue(new UnauthorizedError('Unauthorized'));

    const { result } = renderHook(() => useAuth());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(refreshTokens).not.toHaveBeenCalled();
    expect(setUser).not.toHaveBeenCalled();
    expect(result.current.user).toBe(null);
  });

  test('should not start interval if initial authentication fails with UnauthorizedError', async () => {
    (isAuthenticated as jest.Mock).mockRejectedValue(new UnauthorizedError('Unauthorized'));

    const setIntervalSpy = jest.spyOn(global, 'setInterval');

    const { result } = renderHook(() => useAuth());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(setIntervalSpy).not.toHaveBeenCalled();
    expect(result.current.user).toBe(null);
  });
});
