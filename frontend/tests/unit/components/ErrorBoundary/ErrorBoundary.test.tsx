// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import ErrorBoundary from '../../../../src/components/ErrorBoundary/ErrorBoundary';
import * as AppConfigContext from '../../../../src/context/AppConfigContext';
import * as ActiveSessionContext from '../../../../src/context/ActiveSessionContext';
import * as CookieService from '../../../../src/services/cookies.service';

const mockReload = jest.fn();
Object.defineProperty(window, 'location', {
  value: {
    ...window.location,
    reload: mockReload,
    origin: 'http://localhost',
    href: 'http://localhost/',
  },
  writable: true,
});

const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

function ThrowErrorComponent() {
  throw new Error('Simulated error for ErrorBoundary test');
  // eslint-disable-next-line no-unreachable
  return null;
}

describe('ErrorBoundary behavior in App context', () => {
  const mockUseAppConfigContext = jest.spyOn(AppConfigContext, 'useAppConfigContext');
  const mockUseActiveSession = jest.spyOn(ActiveSessionContext, 'useActiveSession');
  const mockGetCookies = jest.spyOn(CookieService, 'getCookies');

  beforeEach(() => {
    mockReload.mockClear();
    mockNavigate.mockClear();
    mockGetCookies.mockClear();

    mockUseAppConfigContext.mockReturnValue({
      config: { apiBaseUrl: 'http://localhost:8080' },
      loading: false,
      error: null,
      retry: jest.fn(),
    });

    mockUseActiveSession.mockReturnValue({
      expiredActiveSession: false,
      setExpiredActiveSession: jest.fn(),
      user: null,
      setUser: jest.fn(),
    });

    mockGetCookies.mockResolvedValue([]);
  });

  it('should render ErrorBoundaryFallback when a child component throws an error', async () => {
    // eslint-disable-next-line no-console
    const originalConsoleError = console.error;
    // eslint-disable-next-line no-console
    console.error = jest.fn();

    await act(async () => {
      render(
        <BrowserRouter>
          <ErrorBoundary>
            <ThrowErrorComponent />
          </ErrorBoundary>
        </BrowserRouter>,
      );
    });

    expect(screen.getByText('errorBoundary.title')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'errorBoundary.retryButton' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'errorBoundary.homeButton' })).toBeInTheDocument();

    await act(async () => {
      await userEvent.click(screen.getByRole('button', { name: 'errorBoundary.retryButton' }));
    });
    expect(mockReload).toHaveBeenCalledTimes(1);

    await act(async () => {
      await userEvent.click(screen.getByRole('button', { name: 'errorBoundary.homeButton' }));
    });
    expect(mockNavigate).toHaveBeenCalledWith('/dashboard');

    // eslint-disable-next-line no-console
    console.error = originalConsoleError;
  });
});
