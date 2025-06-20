import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import CookieBanner from '../../../src/components/CookieBanner/CookieBanner';
import { useActiveSession } from '../../../src/context/ActiveSessionContext';
import { Cookie } from '../../../src/models/cookie.model';
import { logout, redirectToLogin } from '../../../src/services/auth.service';
import { IApiService } from '../../../src/services/api/IApiService';
import { AppConfigProvider, useAppConfigContext } from '../../../src/context/AppConfigContext';
import {
  createCookiesPolicy,
  getCookies,
  getCookiesPolicybyUserId,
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
};

describe('CookieBanner', () => {
  const mockCookies: Cookie[] = [
    { id: '1', name: 'Essential', content: 'Essential cookies description' },
    { id: '2', name: 'Analytics', content: 'Analytics cookies description' },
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

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      expect(screen.queryByText('Manage Cookie Preferences')).not.toBeInTheDocument();
    });
  });

  test('should show banner if user has not accepted cookies policy', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
    (getCookiesPolicybyUserId as jest.Mock).mockResolvedValue(false);

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Manage Cookie Preferences')).toBeInTheDocument();
      expect(screen.getByText('Essential Cookies')).toBeInTheDocument();
      expect(screen.getByText('Analytics Cookies')).toBeInTheDocument();
    });
  });

  test('should render cookies with switches and disable essential cookies switch', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
    (getCookiesPolicybyUserId as jest.Mock).mockResolvedValue(false);

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      const essentialAccordion = screen
        .getByText('Essential Cookies')
        .closest('.MuiAccordion-root');
      const analyticsAccordion = screen
        .getByText('Analytics Cookies')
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

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Manage Cookie Preferences')).toBeInTheDocument();
    });

    const analyticsAccordion = screen.getByText('Analytics Cookies').closest('.MuiAccordion-root');
    const analyticsSwitch = analyticsAccordion!.querySelector('input[type="checkbox"]')!;
    fireEvent.click(analyticsSwitch);

    expect(analyticsSwitch).not.toBeChecked();
  });

  test('should call createCookiesPolicy with an array of policies and hide banner on accept', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
    (getCookiesPolicybyUserId as jest.Mock).mockResolvedValue(false);
    (createCookiesPolicy as jest.Mock).mockResolvedValue({});

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Manage Cookie Preferences')).toBeInTheDocument();
    });

    const acceptButton = screen.getByRole('button', { name: /Accept and continue/i });
    fireEvent.click(acceptButton);

    await waitFor(() => {
      expect(createCookiesPolicy).toHaveBeenCalledWith(mockApiService, [
        {
          user_id: mockUser.sub,
          acceptance_datetime: expect.any(Date),
          cookie_id: '1',
        },
        {
          user_id: mockUser.sub,
          acceptance_datetime: expect.any(Date),
          cookie_id: '2',
        },
      ]);
      expect(screen.queryByText('Manage Cookie Preferences')).not.toBeInTheDocument();
    });
  });

  test('should call logout and redirectToLogin on exit', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
    (getCookiesPolicybyUserId as jest.Mock).mockResolvedValue(false);
    (logout as jest.Mock).mockResolvedValue(undefined);
    (redirectToLogin as jest.Mock).mockImplementation(() => {});

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Manage Cookie Preferences')).toBeInTheDocument();
    });

    const exitButton = screen.getByRole('button', { name: /Exit Application/i });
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

    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      expect(consoleErrorSpy).toHaveBeenCalledWith('Error fetching cookies:', expect.any(Error));
      expect(screen.getByText('Manage Cookie Preferences')).toBeInTheDocument();
    });

    consoleErrorSpy.mockRestore();
  });

  test('should handle errors from getCookiesPolicybyUserId gracefully', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
    (getCookiesPolicybyUserId as jest.Mock).mockRejectedValue(new Error('Policy error'));

    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Error checking cookies policy:',
        expect.any(Error),
      );
      expect(screen.queryByText('Manage Cookie Preferences')).not.toBeInTheDocument();
    });

    consoleErrorSpy.mockRestore();
  });

  test('should handle errors from createCookiesPolicy gracefully', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
    (getCookiesPolicybyUserId as jest.Mock).mockResolvedValue(false);
    (createCookiesPolicy as jest.Mock).mockRejectedValue(new Error('Create error'));

    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Manage Cookie Preferences')).toBeInTheDocument();
    });

    const acceptButton = screen.getByRole('button', { name: /Accept and continue/i });
    fireEvent.click(acceptButton);

    await waitFor(() => {
      expect(createCookiesPolicy).toHaveBeenCalledWith(mockApiService, [
        {
          user_id: mockUser.sub,
          acceptance_datetime: expect.any(Date),
          cookie_id: '1',
        },
        {
          user_id: mockUser.sub,
          acceptance_datetime: expect.any(Date),
          cookie_id: '2',
        },
      ]);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Error creating cookies policy:',
        expect.any(Error),
      );
      expect(screen.getByText('Manage Cookie Preferences')).toBeInTheDocument();
    });

    consoleErrorSpy.mockRestore();
  });
});
