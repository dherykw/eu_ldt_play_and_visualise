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
import { MemoryRouter } from 'react-router-dom';
import LogoutDialog from '../../../src/components/LogoutDialog/LogoutDialog';
import { useActiveSession } from '../../../src/context/ActiveSessionContext';
import { ApiServiceContext } from '../../../src/context/ApiServiceContext';
import { AppConfigProvider, useAppConfigContext } from '../../../src/context/AppConfigContext';
import { IApiService } from '../../../src/services/api/IApiService';
import { logout } from '../../../src/services/auth.service';

jest.mock('../../../src/services/auth.service', () => ({
  logout: jest.fn().mockResolvedValue(undefined),
  redirectToLogin: jest.fn().mockImplementation(() => {}),
}));

jest.mock('../../../src/context/AppConfigContext', () => ({
  __esModule: true,
  AppConfigProvider: ({ children }: { children: React.ReactNode }) => children,
  useAppConfigContext: jest.fn(),
}));

jest.mock('../../../src/context/ActiveSessionContext', () => ({
  useActiveSession: jest.fn(),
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
    (useActiveSession as jest.Mock).mockReturnValue({
      user: null,
      setUser: jest.fn(),
      expiredActiveSession: false,
      setExpiredActiveSession: jest.fn(),
    });
  });

  test('renders the dialog with title and body', () => {
    render(
      <MemoryRouter>
        <AppConfigProvider>
          <ApiServiceContext.Provider value={mockApiService}>
            <LogoutDialog open handleClose={mockHandleClose} />
          </ApiServiceContext.Provider>
        </AppConfigProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText('dialog.logout.title')).toBeInTheDocument();
    expect(screen.getByText('dialog.logout.body')).toBeInTheDocument();
    expect(screen.getByText('dialog.logout.buttons.confirm')).toBeInTheDocument();
  });

  test('calls handleClose when cancel button is clicked', () => {
    render(
      <MemoryRouter>
        <AppConfigProvider>
          <ApiServiceContext.Provider value={mockApiService}>
            <LogoutDialog open handleClose={mockHandleClose} />
          </ApiServiceContext.Provider>
        </AppConfigProvider>
      </MemoryRouter>,
    );

    const cancelButton = screen.getByText('dialog.logout.buttons.cancel');
    fireEvent.click(cancelButton);

    expect(mockHandleClose).toHaveBeenCalled();
  });

  test('calls logout when confirm button is clicked', async () => {
    render(
      <MemoryRouter>
        <AppConfigProvider>
          <ApiServiceContext.Provider value={mockApiService}>
            <LogoutDialog open handleClose={mockHandleClose} />
          </ApiServiceContext.Provider>
        </AppConfigProvider>
      </MemoryRouter>,
    );
    const confirmButton = screen.getByText('dialog.logout.buttons.confirm');

    fireEvent.click(confirmButton);

    await waitFor(() => {
      expect(logout).toHaveBeenCalledWith(mockApiService);
    });
  });

  test('calls handleClose when close button (X) is clicked', () => {
    jest.clearAllMocks();
    render(
      <MemoryRouter>
        <AppConfigProvider>
          <ApiServiceContext.Provider value={mockApiService}>
            <LogoutDialog open handleClose={mockHandleClose} />
          </ApiServiceContext.Provider>
        </AppConfigProvider>
      </MemoryRouter>,
    );

    const closeButton = screen.getByRole('button', { name: 'close' });
    fireEvent.click(closeButton);

    expect(mockHandleClose).toHaveBeenCalled();
    expect(logout).not.toHaveBeenCalled();
  });
});
