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
import CookieBanner, {
  handleSwitchChange,
} from '../../../src/components/CookieBanner/CookieBanner';
import { useActiveSession } from '../../../src/context/ActiveSessionContext';
import { AppConfigProvider, useAppConfigContext } from '../../../src/context/AppConfigContext';
import { Cookie } from '../../../src/models/cookie.model';
import { IApiService } from '../../../src/services/api/IApiService';
import { logout, redirectToLogin } from '../../../src/services/auth.service';
import {
  createCookiesPolicy,
  getCookies,
  getUserAcceptedCookies,
  updateCookiesPolicy,
} from '../../../src/services/cookies.service';

jest.mock('../../../src/context/ActiveSessionContext');
jest.mock('../../../src/services/cookies.service');
jest.mock('../../../src/services/auth.service');
jest.mock('../../../src/context/AppConfigContext', () => ({
  __esModule: true,
  AppConfigProvider: ({ children }: { children: React.ReactNode }) => children,
  useAppConfigContext: jest.fn(),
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

  test('should call createCookiesPolicy with an array of policies and hide banner on accept', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
    (getUserAcceptedCookies as jest.Mock).mockResolvedValue([]);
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
          cookie_id: '1',
        },
        {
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

  test('should show banner when getCookies fails', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockRejectedValue(new Error('Fetch error'));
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

  test('should call handleLogout when close button (X) is clicked', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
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

  test('should call logout and redirectToLogin when reject button is clicked', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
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

  test('should call onManualClose when closing dialog in manual mode', async () => {
    const mockOnManualClose = jest.fn();
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
    (getUserAcceptedCookies as jest.Mock).mockResolvedValue(['1', '2']);

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} open={true} onManualClose={mockOnManualClose} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('domains.cookies.banner.title')).toBeInTheDocument();
    });

    const closeButton = screen.getByRole('button', { name: 'close' });
    fireEvent.click(closeButton);

    await waitFor(() => {
      expect(mockOnManualClose).toHaveBeenCalled();
    });
  });

  test('should toggle cookie acceptance when clicking switch', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
    (getUserAcceptedCookies as jest.Mock).mockResolvedValue(['1', '2']);
    (updateCookiesPolicy as jest.Mock).mockResolvedValue({});

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} open={true} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('domains.cookies.banner.title')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(getCookies).toHaveBeenCalled();
    });

    const analyticsSwitch = screen.getByRole('switch', {
      name: /domains.cookies.analytics.name/i,
    });
    expect(analyticsSwitch).toBeChecked();

    fireEvent.click(analyticsSwitch);

    expect(analyticsSwitch).not.toBeChecked();

    const acceptButton = screen.getByRole('button', { name: /domains.cookies.buttons.accept/i });
    fireEvent.click(acceptButton);

    await waitFor(() => {
      expect(updateCookiesPolicy).toHaveBeenCalledWith(mockApiService, [
        {
          cookie_id: '1',
        },
      ]);
    });
  });

  test('should display error message when createCookiesPolicy fails', async () => {
    const mockError = new Error('Network error');
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
    (getUserAcceptedCookies as jest.Mock).mockResolvedValue([]);
    (createCookiesPolicy as jest.Mock).mockRejectedValue(mockError);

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
      const errorContainer = screen.getByTestId('cookie-banner-error-message');
      expect(errorContainer).toBeInTheDocument();
      expect(screen.getByText('domains.cookies.errors.saveFailed')).toBeInTheDocument();
    });

    expect(createCookiesPolicy).toHaveBeenCalled();
  });

  test('should display error message when updateCookiesPolicy fails', async () => {
    const mockError = new Error('Update failed');
    (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
    (getCookies as jest.Mock).mockResolvedValue(mockCookies);
    (getUserAcceptedCookies as jest.Mock).mockResolvedValue(['1', '2']);
    (updateCookiesPolicy as jest.Mock).mockRejectedValue(mockError);

    render(
      <AppConfigProvider>
        <CookieBanner apiService={mockApiService} open={true} />
      </AppConfigProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('domains.cookies.banner.title')).toBeInTheDocument();
    });

    const acceptButton = screen.getByRole('button', { name: /domains.cookies.buttons.accept/i });
    fireEvent.click(acceptButton);

    await waitFor(() => {
      const errorContainer = screen.getByTestId('cookie-banner-error-message');
      expect(errorContainer).toBeInTheDocument();
      expect(screen.getByText('domains.cookies.errors.saveFailed')).toBeInTheDocument();
    });

    expect(updateCookiesPolicy).toHaveBeenCalled();
  });

  describe('Cookie banner open logic', () => {
    test('should show banner automatically when user has no accepted cookies policy', async () => {
      (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
      (getCookies as jest.Mock).mockResolvedValue(mockCookies);
      (getUserAcceptedCookies as jest.Mock).mockResolvedValue([]);

      render(
        <AppConfigProvider>
          <CookieBanner apiService={mockApiService} open={undefined} />
        </AppConfigProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText('domains.cookies.banner.title')).toBeInTheDocument();
      });

      expect(screen.getByText('domains.cookies.banner.title')).toBeVisible();
    });

    test('should respect explicit open={true} property to show banner', async () => {
      (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
      (getCookies as jest.Mock).mockResolvedValue(mockCookies);
      (getUserAcceptedCookies as jest.Mock).mockResolvedValue(['1', '2']);

      render(
        <AppConfigProvider>
          <CookieBanner apiService={mockApiService} open={true} />
        </AppConfigProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText('domains.cookies.banner.title')).toBeInTheDocument();
      });
    });

    test('should use showBanner state when open={false} (automatic mode)', async () => {
      (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
      (getCookies as jest.Mock).mockResolvedValue(mockCookies);
      (getUserAcceptedCookies as jest.Mock).mockResolvedValue([]);

      render(
        <AppConfigProvider>
          <CookieBanner apiService={mockApiService} open={false} />
        </AppConfigProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText('domains.cookies.banner.title')).toBeInTheDocument();
      });
    });

    test('should not show banner when user has existing policy and open is not explicitly true', async () => {
      (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
      (getCookies as jest.Mock).mockResolvedValue(mockCookies);
      (getUserAcceptedCookies as jest.Mock).mockResolvedValue(['1', '2']);

      render(
        <AppConfigProvider>
          <CookieBanner apiService={mockApiService} open={false} />
        </AppConfigProvider>,
      );

      await waitFor(() => {
        expect(screen.queryByText('domains.cookies.banner.title')).not.toBeInTheDocument();
      });
    });

    test('should skip fetchCookies when apiService is not provided', async () => {
      const nullApiService = null as unknown as IApiService;
      (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });

      render(
        <AppConfigProvider>
          <CookieBanner apiService={nullApiService} />
        </AppConfigProvider>,
      );

      await waitFor(() => {
        expect(getCookies).not.toHaveBeenCalled();
      });
    });

    test('should reload accepted cookies when open prop changes to true', async () => {
      (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
      (getCookies as jest.Mock).mockResolvedValue(mockCookies);
      (getUserAcceptedCookies as jest.Mock).mockResolvedValue(['1']);

      const { rerender } = render(
        <AppConfigProvider>
          <CookieBanner apiService={mockApiService} open={false} />
        </AppConfigProvider>,
      );

      await waitFor(() => {
        expect(getUserAcceptedCookies).toHaveBeenCalled();
      });

      const initialCallCount = (getUserAcceptedCookies as jest.Mock).mock.calls.length;

      rerender(
        <AppConfigProvider>
          <CookieBanner apiService={mockApiService} open={true} />
        </AppConfigProvider>,
      );

      await waitFor(() => {
        expect((getUserAcceptedCookies as jest.Mock).mock.calls.length).toBeGreaterThan(
          initialCallCount,
        );
      });
    });
  });

  describe('Refresh accepted cookies when dialog opens or user changes', () => {
    test('should use default cookie IDs when opening manually with no user policy', async () => {
      (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
      (getCookies as jest.Mock).mockResolvedValue(mockCookies);
      (getUserAcceptedCookies as jest.Mock).mockResolvedValue([]);
      (updateCookiesPolicy as jest.Mock).mockResolvedValue({});

      render(
        <AppConfigProvider>
          <CookieBanner apiService={mockApiService} open={true} />
        </AppConfigProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText('domains.cookies.banner.title')).toBeInTheDocument();
      });

      await waitFor(() => {
        expect(getCookies).toHaveBeenCalled();
      });

      const acceptButton = screen.getByRole('button', { name: /domains.cookies.buttons.accept/i });
      fireEvent.click(acceptButton);

      await waitFor(() => {
        expect(updateCookiesPolicy).toHaveBeenCalledWith(mockApiService, [
          {
            cookie_id: '1',
          },
          {
            cookie_id: '2',
          },
        ]);
      });
    });

    test('should reload cookies when user changes', async () => {
      const mockUser1 = { sub: 'user-1' };
      const mockUser2 = { sub: 'user-2' };

      (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser1 });
      (getCookies as jest.Mock).mockResolvedValue(mockCookies);
      (getUserAcceptedCookies as jest.Mock).mockResolvedValue(['1']);

      const { rerender } = render(
        <AppConfigProvider>
          <CookieBanner apiService={mockApiService} open={true} />
        </AppConfigProvider>,
      );

      await waitFor(() => {
        expect(getUserAcceptedCookies).toHaveBeenCalledWith(mockApiService, mockUser1.sub);
      });

      const initialCallCount = (getUserAcceptedCookies as jest.Mock).mock.calls.length;

      (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser2 });

      rerender(
        <AppConfigProvider>
          <CookieBanner apiService={mockApiService} open={true} />
        </AppConfigProvider>,
      );

      await waitFor(() => {
        expect((getUserAcceptedCookies as jest.Mock).mock.calls.length).toBeGreaterThan(
          initialCallCount,
        );
        expect(getUserAcceptedCookies).toHaveBeenCalledWith(mockApiService, mockUser2.sub);
      });
    });

    test('should reload cookies when apiService changes', async () => {
      const mockApiService2: IApiService = {
        getAll: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        request: jest.fn(),
        subscribeToSse: jest.fn(),
      };

      (useActiveSession as jest.Mock).mockReturnValue({ user: mockUser });
      (getCookies as jest.Mock).mockResolvedValue(mockCookies);
      (getUserAcceptedCookies as jest.Mock).mockResolvedValue(['1']);

      const { rerender } = render(
        <AppConfigProvider>
          <CookieBanner apiService={mockApiService} open={true} />
        </AppConfigProvider>,
      );

      await waitFor(() => {
        expect(getUserAcceptedCookies).toHaveBeenCalledWith(mockApiService, mockUser.sub);
      });

      (getUserAcceptedCookies as jest.Mock).mockClear();

      rerender(
        <AppConfigProvider>
          <CookieBanner apiService={mockApiService2} open={true} />
        </AppConfigProvider>,
      );

      await waitFor(() => {
        expect(getUserAcceptedCookies).toHaveBeenCalledWith(mockApiService2, mockUser.sub);
      });
    });
  });

  describe('handleSwitchChange', () => {
    test('should add cookieId to array when not present', () => {
      const mockSetAcceptedCookies = jest.fn();
      const mockEvent = {
        stopPropagation: jest.fn(),
      } as unknown as React.ChangeEvent<HTMLInputElement>;

      handleSwitchChange('cookie3', mockEvent, mockSetAcceptedCookies);

      expect(mockEvent.stopPropagation).toHaveBeenCalled();
      expect(mockSetAcceptedCookies).toHaveBeenCalled();

      const updaterFunction = mockSetAcceptedCookies.mock.calls[0][0];
      const result = updaterFunction(['cookie1', 'cookie2']);

      expect(result).toEqual(['cookie1', 'cookie2', 'cookie3']);
    });

    test('should remove cookieId from array when present', () => {
      const mockSetAcceptedCookies = jest.fn();
      const mockEvent = {
        stopPropagation: jest.fn(),
      } as unknown as React.ChangeEvent<HTMLInputElement>;

      handleSwitchChange('cookie2', mockEvent, mockSetAcceptedCookies);

      expect(mockEvent.stopPropagation).toHaveBeenCalled();
      expect(mockSetAcceptedCookies).toHaveBeenCalled();

      const updaterFunction = mockSetAcceptedCookies.mock.calls[0][0];
      const result = updaterFunction(['cookie1', 'cookie2', 'cookie3']);

      expect(result).toEqual(['cookie1', 'cookie3']);
    });
  });

  describe('handleSwitchChange', () => {
    test('should add cookieId to array when not present', () => {
      const mockSetAcceptedCookies = jest.fn();
      const mockEvent = {
        stopPropagation: jest.fn(),
      } as unknown as React.ChangeEvent<HTMLInputElement>;

      handleSwitchChange('cookie3', mockEvent, mockSetAcceptedCookies);

      expect(mockEvent.stopPropagation).toHaveBeenCalled();
      expect(mockSetAcceptedCookies).toHaveBeenCalled();

      const updaterFunction = mockSetAcceptedCookies.mock.calls[0][0];
      const result = updaterFunction(['cookie1', 'cookie2']);

      expect(result).toEqual(['cookie1', 'cookie2', 'cookie3']);
    });

    test('should remove cookieId from array when present', () => {
      const mockSetAcceptedCookies = jest.fn();
      const mockEvent = {
        stopPropagation: jest.fn(),
      } as unknown as React.ChangeEvent<HTMLInputElement>;

      handleSwitchChange('cookie2', mockEvent, mockSetAcceptedCookies);

      expect(mockEvent.stopPropagation).toHaveBeenCalled();
      expect(mockSetAcceptedCookies).toHaveBeenCalled();

      const updaterFunction = mockSetAcceptedCookies.mock.calls[0][0];
      const result = updaterFunction(['cookie1', 'cookie2', 'cookie3']);

      expect(result).toEqual(['cookie1', 'cookie3']);
    });
  });
});
