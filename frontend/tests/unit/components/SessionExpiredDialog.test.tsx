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
    expect(screen.getByText('dialog.sessionExpired.title')).toBeInTheDocument();
    expect(screen.getByText(/dialog\.sessionExpired\.body/)).toBeInTheDocument();
    expect(screen.getByText(/dialog\.sessionExpired\.summary/)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'dialog.sessionExpired.button' }),
    ).toBeInTheDocument();
  });

  it('should not render dialog when open is false', () => {
    render(
      <AppConfigProvider>
        <SessionExpiredDialog open={false} />
      </AppConfigProvider>,
    );
    expect(screen.queryByText('dialog.sessionExpired.title')).not.toBeInTheDocument();
  });

  it('should call redirectToLogin when button is clicked', async () => {
    render(
      <AppConfigProvider>
        <SessionExpiredDialog open />
      </AppConfigProvider>,
    );
    const button = screen.getByRole('button', { name: 'dialog.sessionExpired.button' });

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
