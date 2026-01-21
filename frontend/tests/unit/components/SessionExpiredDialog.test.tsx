// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import SessionExpiredDialog from '../../../src/components/SessionExpiredDialog';
import { AppConfigProvider, useAppConfigContext } from '../../../src/context/AppConfigContext';
import * as authService from '../../../src/services/auth.service';

jest.mock('../../../src/config/config.const', () => 'http://localhost:3000');
jest.mock('../../../src/context/AppConfigContext', () => ({
  __esModule: true,
  AppConfigProvider: ({ children }: { children: React.ReactNode }) => children,
  useAppConfigContext: jest.fn(),
}));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      const translations: Record<string, string> = {
        'dialog.sessionExpired.title': 'Your session expired',
        'dialog.sessionExpired.body': 'Your session has expired due to inactivity.',
        'dialog.sessionExpired.summary': 'Please login again to continue using the app.',
        'dialog.sessionExpired.button': 'Login again',
      };
      return translations[key] || key;
    },
  }),
}));

const MOCK_API_BASE_URL = 'http://localhost:3000/api';

describe('SessionExpiredDialog component', () => {
  beforeEach(() => {
    jest.spyOn(authService, 'redirectToLogin').mockImplementation(async () => {});
    (useAppConfigContext as jest.Mock).mockReturnValue({
      config: { apiBaseUrl: MOCK_API_BASE_URL },
      loading: false,
      error: null,
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should render dialog with correct text when open is true', () => {
    render(
      <AppConfigProvider>
        <SessionExpiredDialog open />
      </AppConfigProvider>,
    );
    expect(screen.getByText('Your session expired')).toBeInTheDocument();
    expect(screen.getByText(/Your session has expired due to inactivity/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Login again/i })).toBeInTheDocument();
  });

  it('should not render dialog when open is false', () => {
    render(
      <AppConfigProvider>
        <SessionExpiredDialog open={false} />
      </AppConfigProvider>,
    );
    expect(screen.queryByText('Your session expired')).not.toBeInTheDocument();
  });

  it('should call redirectToLogin when button is clicked', async () => {
    render(
      <AppConfigProvider>
        <SessionExpiredDialog open />
      </AppConfigProvider>,
    );
    const button = screen.getByRole('button', { name: /Login again/i });

    fireEvent.click(button);

    await Promise.resolve();

    expect(authService.redirectToLogin).toHaveBeenCalledWith(MOCK_API_BASE_URL);
  });

  it('should call redirectToLogin when close button is clicked', async () => {
    render(
      <AppConfigProvider>
        <SessionExpiredDialog open />
      </AppConfigProvider>,
    );
    const closeButton = screen.getByLabelText('close');

    fireEvent.click(closeButton);

    await Promise.resolve();

    expect(authService.redirectToLogin).toHaveBeenCalledWith(MOCK_API_BASE_URL);
  });
});
