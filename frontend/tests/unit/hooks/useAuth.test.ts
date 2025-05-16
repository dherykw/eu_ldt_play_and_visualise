import '@testing-library/jest-dom';
import { renderHook } from '@testing-library/react';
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
  const setExpiredActiveSession = jest.fn();

  beforeEach(() => {
    navigate = jest.fn();
    (useNavigate as jest.Mock).mockReturnValue(navigate);
    (useActiveSession as jest.Mock).mockReturnValue({ setExpiredActiveSession });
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

    await act(async () => {
      jest.runOnlyPendingTimers();
    });

    expect(result.current.user).toEqual(MOCK_USER);
    expect(navigate).toHaveBeenCalledWith('/', { replace: true });

    await act(async () => {
      jest.advanceTimersByTime(1000 * 60 * 10);
    });

    expect(refreshTokens).toHaveBeenCalled();
    expect(result.current.loading).toBe(false);
  });

  test('should call setExpiredActiveSession and stop interval on refreshTokens failure', async () => {
    (isAuthenticated as jest.Mock).mockResolvedValue(MOCK_USER);
    (refreshTokens as jest.Mock).mockRejectedValue(new Error('fail'));

    renderHook(() => useAuth());

    await act(async () => {
      jest.runOnlyPendingTimers();
    });

    await act(async () => {
      jest.advanceTimersByTime(1000 * 60 * 10);
    });

    expect(setExpiredActiveSession).toHaveBeenCalledWith(true);
  });

  test('should try to refresh tokens and set user if error is not UnauthorizedError', async () => {
    const mockRefreshUser = MOCK_USER;

    (isAuthenticated as jest.Mock)
      .mockRejectedValueOnce(new Error('Some error'))
      .mockResolvedValueOnce(mockRefreshUser);
    (refreshTokens as jest.Mock).mockResolvedValue(undefined);

    const { result } = renderHook(() => useAuth());

    await act(async () => {
      jest.runOnlyPendingTimers();
    });

    expect(refreshTokens).toHaveBeenCalled();
    expect(result.current.user).toEqual(mockRefreshUser);
    expect(navigate).toHaveBeenCalledWith('/', { replace: true });
    expect(result.current.loading).toBe(false);
  });

  test('should redirect to login url if refreshTokens and isAuthenticated fail after general error', async () => {
    const mockLoginUrl = 'https://login.example.com';
    (isAuthenticated as jest.Mock).mockRejectedValue(new Error('Other Error'));
    (refreshTokens as jest.Mock).mockRejectedValue(new Error('fail'));
    (getLoginUrl as jest.Mock).mockResolvedValue(mockLoginUrl);

    Object.defineProperty(window, 'location', {
      value: { href: '' },
      writable: true,
    });

    renderHook(() => useAuth());

    await act(async () => {
      jest.runOnlyPendingTimers();
    });

    expect(getLoginUrl).toHaveBeenCalled();
    expect(window.location.href).toBe(mockLoginUrl);
  });

  test('should not handle UnauthorizedError specially, just skip to finally block', async () => {
    (isAuthenticated as jest.Mock).mockRejectedValue(new UnauthorizedError('Unauthorized'));

    const { result } = renderHook(() => useAuth());

    await act(async () => {
      jest.runOnlyPendingTimers();
    });

    expect(refreshTokens).not.toHaveBeenCalled();
    expect(result.current.user).toBe(null);
    expect(result.current.loading).toBe(false);
  });
});
