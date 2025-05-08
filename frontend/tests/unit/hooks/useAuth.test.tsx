// import '@testing-library/jest-dom';
// import { renderHook } from '@testing-library/react';
// import { act } from 'react';
// import { NavigateFunction, useNavigate } from 'react-router-dom';
// import { useActiveSession } from '../../../src/context/ActiveSessionContext';
// import useAuth from '../../../src/hooks/useAuth';
// import { isAuthenticated, refreshTokens } from '../../../src/services/auth.service';
// import { MOCK_USER } from '../../constants';

// jest.mock('../../../src/config/config.const', () => ({
//   __esModule: true,
//   default: 'https://mocked-api.com',
// }));

// jest.mock('../../../src/services/auth.service');
// jest.mock('react-router-dom', () => ({
//   useNavigate: jest.fn(),
// }));
// jest.mock('../../../src/context/ActiveSessionContext');

// describe('useAuth', () => {
//   let navigate: NavigateFunction;
//   const setExpiredActiveSession = jest.fn();

//   beforeEach(() => {
//     navigate = jest.fn();
//     (useNavigate as jest.Mock).mockReturnValue(navigate);
//     (useActiveSession as jest.Mock).mockReturnValue({ setExpiredActiveSession });
//   });

//   afterEach(() => {
//     jest.clearAllMocks();
//   });

//   test('should set user if authenticated and start refresh interval', async () => {
//     jest.useFakeTimers();
//     const mockUser = MOCK_USER;
//     (isAuthenticated as jest.Mock).mockResolvedValue(mockUser);
//     (refreshTokens as jest.Mock).mockResolvedValue(undefined);

//     const { result } = renderHook(() => useAuth());
//     expect(result.current.loading).toBe(true);

//     await act(async () => {
//       jest.runOnlyPendingTimers();
//     });

//     expect(result.current.user).toEqual(mockUser);
//     expect(result.current.loading).toBe(false);
//     expect(refreshTokens).not.toHaveBeenCalled();

//     await act(async () => {
//       jest.advanceTimersByTime(1000 * 60 * 10);
//     });

//     expect(refreshTokens).toHaveBeenCalled();
//     jest.useRealTimers();
//   });

//   test('should call setExpiredActiveSession on refreshTokens failure', async () => {
//     jest.useFakeTimers();

//     (isAuthenticated as jest.Mock).mockResolvedValue(MOCK_USER);
//     (refreshTokens as jest.Mock).mockRejectedValue(new Error('fail'));

//     /* eslint-disable @typescript-eslint/no-unused-vars */
//     const { result } = renderHook(() => useAuth());
//     /* eslint-enable @typescript-eslint/no-unused-vars */

//     await act(async () => {});

//     await act(async () => {
//       jest.advanceTimersByTime(1000 * 60 * 10);
//     });

//     expect(setExpiredActiveSession).toHaveBeenCalledWith(true);

//     jest.useRealTimers();
//   });

//   test('should navigate to /500 on other errors', async () => {
//     (isAuthenticated as jest.Mock).mockRejectedValue(new Error('Test Error'));

//     renderHook(() => useAuth());
//     await act(async () => {});

//     expect(navigate).toHaveBeenCalledWith('/500', { replace: true });
//   });
// });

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
  const setUser = jest.fn();

  beforeEach(() => {
    navigate = jest.fn();
    (useNavigate as jest.Mock).mockReturnValue(navigate);
    (useActiveSession as jest.Mock).mockReturnValue({ setExpiredActiveSession, setUser });
    // Mock window.location.href to avoid real redirects
    Object.defineProperty(window, 'location', {
      value: { href: '' },
      writable: true,
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('should set user if authenticated, navigate to /, and start refresh interval', async () => {
    jest.useFakeTimers();
    const mockUser = MOCK_USER;
    const mockLoginUrl = 'https://mocked-login.com';
    (isAuthenticated as jest.Mock).mockResolvedValue(mockUser);
    (refreshTokens as jest.Mock).mockResolvedValue(undefined);
    (getLoginUrl as jest.Mock).mockResolvedValue(mockLoginUrl);

    const { result } = renderHook(() => useAuth());

    expect(result.current.loading).toBe(true);

    await act(async () => {
      await Promise.resolve(); // Wait for useEffect to resolve
    });

    expect(isAuthenticated).toHaveBeenCalled();
    expect(setUser).toHaveBeenCalledWith(mockUser);
    expect(result.current.user).toEqual(mockUser);
    expect(result.current.loading).toBe(false);
    expect(navigate).toHaveBeenCalledWith('/', { replace: true });
    expect(refreshTokens).not.toHaveBeenCalled();

    await act(async () => {
      jest.advanceTimersByTime(1000 * 60 * 10);
    });

    expect(refreshTokens).toHaveBeenCalled();
    jest.useRealTimers();
  });

  test('should call setExpiredActiveSession on refreshTokens failure', async () => {
    jest.useFakeTimers();
    const mockUser = MOCK_USER;
    (isAuthenticated as jest.Mock).mockResolvedValue(mockUser);
    (refreshTokens as jest.Mock).mockRejectedValue(new Error('fail'));

    const { result } = renderHook(() => useAuth());

    await act(async () => {
      await Promise.resolve(); // Wait for useEffect to resolve
    });

    expect(result.current.user).toEqual(mockUser);
    expect(result.current.loading).toBe(false);

    await act(async () => {
      jest.advanceTimersByTime(1000 * 60 * 10);
    });

    expect(refreshTokens).toHaveBeenCalled();
    expect(setExpiredActiveSession).toHaveBeenCalledWith(true);

    jest.useRealTimers();
  });

  test('should navigate to /500 on non-UnauthorizedError', async () => {
    const mockError = new Error('Test Error');
    (isAuthenticated as jest.Mock).mockRejectedValue(mockError);

    const { result } = renderHook(() => useAuth());

    await act(async () => {
      await Promise.resolve(); // Wait for useEffect to resolve
    });

    expect(result.current.loading).toBe(false);
    expect(navigate).toHaveBeenCalledWith('/500', { replace: true });
  });

  test('should redirect to login URL on UnauthorizedError', async () => {
    const mockLoginUrl = 'https://mocked-login.com';
    (isAuthenticated as jest.Mock).mockRejectedValue(new UnauthorizedError('Unauthorized'));
    (getLoginUrl as jest.Mock).mockResolvedValue(mockLoginUrl);

    const { result } = renderHook(() => useAuth());

    await act(async () => {
      await Promise.resolve(); // Wait for useEffect to resolve
    });

    expect(result.current.loading).toBe(false);
    expect(getLoginUrl).toHaveBeenCalled();
    expect(window.location.href).toBe(mockLoginUrl);
  });
});
