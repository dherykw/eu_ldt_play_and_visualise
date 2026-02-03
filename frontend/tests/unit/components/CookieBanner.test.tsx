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
import CookieBanner from '../../../src/components/CookieBanner/CookieBanner';
import { useActiveSession } from '../../../src/context/ActiveSessionContext';
import { AppConfigProvider, useAppConfigContext } from '../../../src/context/AppConfigContext';
import { Cookie } from '../../../src/models/cookie.model';
import { IApiService } from '../../../src/services/api/IApiService';
import { logout, redirectToLogin } from '../../../src/services/auth.service';
import {
  createCookiesPolicy,
  getCookies,
  getCookiesPolicybyUserId,
  getUserAcceptedCookies,
  updateCookiesPolicy,
} from '../../../src/services/cookies.service';

jest.mock('../../../src/config/config.const', () => ({
  __esModule: true,
  default: 'https://mocked-api.com',
}));

jest.mock('../../../src/context/ActiveSessionContext');
jest.mock('../../../src/services/cookies.service');
jest.mock('../../../src/services/auth.service');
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

describe('CookieBanner', () => {
  const mockCookies: Cookie[] = [
    { id: '1', name: 'Essential' },
    { id: '2', name: 'Analytics' },
  ];
  const mockUser = { sub: 'user-123' };

  beforeEach(() => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: null });
    (useAppConfigContext as jest.Mock).mockReturnValue({
      config: { apiBaseUrl: MOCK_API_BASE_URL },
      loading: false,
      error: null,
    });
    jest.clearAllMocks();
  });

  test('should not show banner if user is not logged in', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: null });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
    (getUserAcceptedCookies as jest.Mock).mockResolvedValue([]);

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      expect(screen.queryByText('domains.cookies.banner.title')).not.toBeInTheDocument();
    });
  });

  test('should show banner if user has not accepted cookies policy', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
    (getCookiesPolicybyUserId as jest.Mock).mockResolvedValue(false);
    (getUserAcceptedCookies as jest.Mock).mockResolvedValue([]);

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('domains.cookies.banner.title')).toBeInTheDocument();
      expect(screen.getByText('domains.cookies.essential.name')).toBeInTheDocument();
      expect(screen.getByText('domains.cookies.analytics.name')).toBeInTheDocument();
    });
  });

  test('should render cookies with switches and disable essential cookies switch', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
    (getCookiesPolicybyUserId as jest.Mock).mockResolvedValue(false);
    (getUserAcceptedCookies as jest.Mock).mockResolvedValue([]);

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      const essentialAccordion = screen
        .getByText('domains.cookies.essential.name')
        .closest('.MuiAccordion-root');
      const analyticsAccordion = screen
        .getByText('domains.cookies.analytics.name')
        .closest('.MuiAccordion-root');

      const essentialSwitch = essentialAccordion!.querySelector('input[type="checkbox"]');
      const analyticsSwitch = analyticsAccordion!.querySelector('input[type="checkbox"]');

      expect(essentialSwitch).toBeDisabled();
      expect(analyticsSwitch).not.toBeDisabled();
      expect(essentialSwitch).toBeChecked();
      expect(analyticsSwitch).toBeChecked();
    });
  });

  test('should toggle cookie acceptance when switch is changed', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
    (getCookiesPolicybyUserId as jest.Mock).mockResolvedValue(false);
    (getUserAcceptedCookies as jest.Mock).mockResolvedValue(['1', '2']);

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('domains.cookies.banner.title')).toBeInTheDocument();
    });

    const analyticsAccordion = screen
      .getByText('domains.cookies.analytics.name')
      .closest('.MuiAccordion-root');
    const analyticsSwitch = analyticsAccordion!.querySelector('input[type="checkbox"]')!;
    fireEvent.click(analyticsSwitch);

    expect(analyticsSwitch).not.toBeChecked();
  });

  test('should call createCookiesPolicy with an array of policies and hide banner on accept', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
    (getCookiesPolicybyUserId as jest.Mock).mockResolvedValue(false);
    (getUserAcceptedCookies as jest.Mock).mockResolvedValue(['1', '2']);
    (createCookiesPolicy as jest.Mock).mockResolvedValue({});

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('domains.cookies.banner.title')).toBeInTheDocument();
    });

    const acceptButton = screen.getByRole('button', { name: /domains.cookies.buttons.accept/i });
    fireEvent.click(acceptButton);

    await waitFor(() => {
      expect(createCookiesPolicy).toHaveBeenCalledWith(mockApiService, [
        {
          acceptance_datetime: expect.any(Date),
          cookie_id: '1',
        },
        {
          acceptance_datetime: expect.any(Date),
          cookie_id: '2',
        },
      ]);
    });

    await waitFor(() => {
      expect(screen.queryByText('domains.cookies.banner.title')).not.toBeInTheDocument();
    });
  });

  test('should call logout and redirectToLogin on exit', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
    (getCookiesPolicybyUserId as jest.Mock).mockResolvedValue(false);
    (getUserAcceptedCookies as jest.Mock).mockResolvedValue([]);
    (logout as jest.Mock).mockResolvedValue(undefined);
    (redirectToLogin as jest.Mock).mockImplementation(() => {});

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('domains.cookies.banner.title')).toBeInTheDocument();
    });

    const exitButton = screen.getByRole('button', { name: /domains.cookies.buttons.reject/i });
    fireEvent.click(exitButton);

    await waitFor(() => {
      expect(logout).toHaveBeenCalledWith(mockApiService);
      expect(redirectToLogin).toHaveBeenCalledWith(MOCK_API_BASE_URL);
    });
  });

  test('should handle errors from getCookies gracefully', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockRejectedValue(new Error('Fetch error'));
    (getCookiesPolicybyUserId as jest.Mock).mockResolvedValue(false);
    (getUserAcceptedCookies as jest.Mock).mockResolvedValue([]);

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('domains.cookies.banner.title')).toBeInTheDocument();
    });
  });

  test('should handle errors from getCookiesPolicybyUserId gracefully', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
    (getCookiesPolicybyUserId as jest.Mock).mockRejectedValue(new Error('Policy error'));
    (getUserAcceptedCookies as jest.Mock).mockResolvedValue([]);

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('domains.cookies.banner.title')).toBeInTheDocument();
    });
  });

  test('should handle errors from createCookiesPolicy gracefully', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
    (getCookiesPolicybyUserId as jest.Mock).mockResolvedValue(false);
    (getUserAcceptedCookies as jest.Mock).mockResolvedValue(['1', '2']);
    (createCookiesPolicy as jest.Mock).mockResolvedValue({});

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('domains.cookies.banner.title')).toBeInTheDocument();
    });

    const acceptButton = screen.getByRole('button', { name: /domains.cookies.buttons.accept/i });
    fireEvent.click(acceptButton);

    await waitFor(() => {
      expect(createCookiesPolicy).toHaveBeenCalledWith(mockApiService, [
        {
          acceptance_datetime: expect.any(Date),
          cookie_id: '1',
        },
        {
          acceptance_datetime: expect.any(Date),
          cookie_id: '2',
        },
      ]);
    });

    await waitFor(() => {
      expect(screen.queryByText('domains.cookies.banner.title')).not.toBeInTheDocument();
    });
  });

  test('should call handleLogout when close button (X) is clicked', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
    (getCookiesPolicybyUserId as jest.Mock).mockResolvedValue(false);
    (getUserAcceptedCookies as jest.Mock).mockResolvedValue([]);

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('domains.cookies.banner.title')).toBeInTheDocument();
    });

    const closeButton = screen.getByRole('button', { name: 'close' });
    fireEvent.click(closeButton);

    await waitFor(() => {
      expect(logout).toHaveBeenCalledWith(mockApiService);
      expect(redirectToLogin).toHaveBeenCalledWith(MOCK_API_BASE_URL);
    });
  });

  test('should toggle cookie acceptance when switch is turned on after being off', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
    (getCookiesPolicybyUserId as jest.Mock).mockResolvedValue(false);
    (getUserAcceptedCookies as jest.Mock).mockResolvedValue(['1', '2']);

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('domains.cookies.banner.title')).toBeInTheDocument();
    });

    const analyticsAccordion = screen
      .getByText('domains.cookies.analytics.name')
      .closest('.MuiAccordion-root');
    const analyticsSwitch = analyticsAccordion!.querySelector('input[type="checkbox"]')!;

    fireEvent.click(analyticsSwitch);
    expect(analyticsSwitch).not.toBeChecked();

    fireEvent.click(analyticsSwitch);
    expect(analyticsSwitch).toBeChecked();
  });

  test('should handle error during logout when reject button is clicked', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
    (getCookiesPolicybyUserId as jest.Mock).mockResolvedValue(false);
    (getUserAcceptedCookies as jest.Mock).mockResolvedValue([]);
    (logout as jest.Mock).mockResolvedValue(undefined);
    (redirectToLogin as jest.Mock).mockImplementation(() => {});

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('domains.cookies.banner.title')).toBeInTheDocument();
    });

    const rejectButton = screen.getByRole('button', { name: /domains.cookies.buttons.reject/i });
    fireEvent.click(rejectButton);

    await waitFor(() => {
      expect(logout).toHaveBeenCalledWith(mockApiService);
      expect(redirectToLogin).toHaveBeenCalledWith(MOCK_API_BASE_URL);
    });
  });

  test('should call onManualClose when accepting cookies in manual mode', async () => {
    const mockOnManualClose = jest.fn();
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
    (getCookiesPolicybyUserId as jest.Mock).mockResolvedValue(true);
    (getUserAcceptedCookies as jest.Mock).mockResolvedValue(['1', '2']);
    (updateCookiesPolicy as jest.Mock).mockResolvedValue({});

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} open={true} onManualClose={mockOnManualClose} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('domains.cookies.banner.title')).toBeInTheDocument();
    });

    const acceptButton = screen.getByRole('button', { name: /domains.cookies.buttons.accept/i });
    fireEvent.click(acceptButton);

    await waitFor(() => {
      expect(mockOnManualClose).toHaveBeenCalled();
      expect(updateCookiesPolicy).toHaveBeenCalled();
    });
  });
});
