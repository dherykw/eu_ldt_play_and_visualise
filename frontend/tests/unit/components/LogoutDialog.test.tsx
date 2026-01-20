// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import LogoutDialog from '../../../src/components/LogoutDialog/LogoutDialog';
import { ApiServiceContext } from '../../../src/context/ApiServiceContext';
import { AppConfigProvider, useAppConfigContext } from '../../../src/context/AppConfigContext';
import { IApiService } from '../../../src/services/api/IApiService';
import { logout, redirectToLogin } from '../../../src/services/auth.service';

jest.mock('../../../src/services/auth.service', () => ({
  logout: jest.fn().mockResolvedValue(undefined),
  redirectToLogin: jest.fn().mockImplementation(() => {}),
}));

jest.mock('../../../src/context/AppConfigContext', () => ({
  __esModule: true,
  AppConfigProvider: ({ children }: { children: React.ReactNode }) => children,
  useAppConfigContext: jest.fn(),
}));

// Mock react-i18next with actual translations for this test
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      const translations: Record<string, string> = {
        'common.cancel': 'Cancel',
        'dialog.logout.title': 'Log out',
        'dialog.logout.body': 'Are you sure you want to log out?',
        'dialog.logout.buttons.cancel': 'Cancel',
        'dialog.logout.buttons.confirm': 'Yes, Log out',
      };
      return translations[key] || key;
    },
    i18n: {
      changeLanguage: () => new Promise(() => {}),
    },
  }),
}));

const MOCK_API_BASE_URL = 'http://localhost:3000/api';

const mockApiService: IApiService = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
  subscribeToSse: jest.fn(),
};

describe('LogoutDialog Component', () => {
  const mockHandleClose = jest.fn();

  beforeEach(() => {
    mockHandleClose.mockClear();
    (useAppConfigContext as jest.Mock).mockReturnValue({
      config: { apiBaseUrl: MOCK_API_BASE_URL },
      loading: false,
      error: null,
    });
  });

  test('renders the dialog with title and body', () => {
    render(
      <AppConfigProvider>
        <ApiServiceContext.Provider value={mockApiService}>
          <LogoutDialog open handleClose={mockHandleClose} />
        </ApiServiceContext.Provider>
      </AppConfigProvider>,
    );

    expect(screen.getByText('Log out')).toBeInTheDocument();
    expect(screen.getByText('Are you sure you want to log out?')).toBeInTheDocument();
    expect(screen.getByText('Yes, Log out')).toBeInTheDocument();
  });

  test('calls handleClose when cancel button is clicked', () => {
    render(
      <AppConfigProvider>
        <ApiServiceContext.Provider value={mockApiService}>
          <LogoutDialog open handleClose={mockHandleClose} />
        </ApiServiceContext.Provider>
      </AppConfigProvider>,
    );

    const cancelButton = screen.getByText('Cancel');
    fireEvent.click(cancelButton);

    expect(mockHandleClose).toHaveBeenCalled();
  });

  test('calls logout and redirectToLogin when confirm button is clicked', async () => {
    render(
      <AppConfigProvider>
        <ApiServiceContext.Provider value={mockApiService}>
          <LogoutDialog open handleClose={mockHandleClose} />
        </ApiServiceContext.Provider>
      </AppConfigProvider>,
    );
    const confirmButton = screen.getByText('Yes, Log out');

    fireEvent.click(confirmButton);

    await waitFor(() => {
      expect(logout).toHaveBeenCalledWith(mockApiService);
      expect(redirectToLogin).toHaveBeenCalledWith(MOCK_API_BASE_URL);
    });
  });

  test('calls handleClose when close button (X) is clicked', () => {
    jest.clearAllMocks();
    render(
      <AppConfigProvider>
        <ApiServiceContext.Provider value={mockApiService}>
          <LogoutDialog open handleClose={mockHandleClose} />
        </ApiServiceContext.Provider>
      </AppConfigProvider>,
    );

    const closeButton = screen.getByRole('button', { name: 'close' });
    fireEvent.click(closeButton);

    expect(mockHandleClose).toHaveBeenCalled();
    expect(logout).not.toHaveBeenCalled();
  });
});
