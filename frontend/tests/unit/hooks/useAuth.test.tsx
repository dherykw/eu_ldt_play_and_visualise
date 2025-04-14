import '@testing-library/jest-dom';
import { NavigateFunction, useNavigate } from 'react-router-dom';
import { renderHook } from '@testing-library/react';
import { act } from 'react';
import { isAuthenticated } from '../../../src/services/auth.service';
import useAuth from '../../../src/hooks/useAuth';
import { MOCK_USER } from '../../constants';

jest.mock('../../../src/config/config.const', () => ({
  __esModule: true,
  default: 'https://mocked-api.com',
}));

jest.mock('../../../src/services/auth.service');

jest.mock('react-router-dom', () => ({
  useNavigate: jest.fn(),
}));

describe('useAuth', () => {
  let navigate: NavigateFunction;

  beforeEach(() => {
    navigate = jest.fn();
    (useNavigate as jest.Mock).mockReturnValue(navigate);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('should set user if authenticated', async () => {
    const mockUser = MOCK_USER;
    (isAuthenticated as jest.Mock).mockResolvedValue(mockUser);
    const { result } = renderHook(() => useAuth());

    expect(result.current.loading).toBe(true);
    await act(async () => {});
    expect(result.current.user).toEqual(mockUser);
    expect(result.current.loading).toBe(false);
  });

  test('should navigate to /500 on other errors', async () => {
    (isAuthenticated as jest.Mock).mockRejectedValue(new Error('Test Error'));

    renderHook(() => useAuth());
    await act(async () => {});

    expect(navigate).toHaveBeenCalledWith('/500', { replace: true });
  });
});
