// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import '@testing-library/jest-dom';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Toolbar from '../../../src/components/Toolbar/Toolbar';
import { useActiveSession } from '../../../src/context/ActiveSessionContext';
import { ApiServiceContext } from '../../../src/context/ApiServiceContext';
import { useAppConfigContext } from '../../../src/context/AppConfigContext';
import useApiCall from '../../../src/hooks/useApiCall';
import { FetchApiService } from '../../../src/services/api';

jest.mock('../../../src/hooks/useApiCall');
jest.mock('../../../src/context/AppConfigContext');
jest.mock('../../../src/services/api/FetchApiService');
jest.mock('../../../src/context/ActiveSessionContext', () => ({
  useActiveSession: jest.fn(),
}));
jest.mock('../../../src/assets/images/eu-ldt-toolbox.svg', () => ({
  default: 'logo.svg',
}));
jest.mock('../../../src/components/AccountMenu/AccountMenu', () => {
  function MockAccountMenu({
    anchorEl,
    handleClose,
  }: {
    readonly anchorEl: HTMLElement | null;
    readonly handleClose: () => void;
  }) {
    if (!anchorEl) return null;

    return (
      <div>
        <div data-testid="account-menu">Mocked AccountMenu</div>
        <button type="button" onClick={handleClose} data-testid="account-backdrop">
          Close
        </button>
      </div>
    );
  }
  return MockAccountMenu;
});
jest.mock('../../../src/components/Toolbar/ToolsMenu', () => {
  function MockToolsMenu({
    anchorEl,
    handleClose,
  }: {
    readonly anchorEl: HTMLElement | null;
    readonly handleClose: () => void;
  }) {
    if (!anchorEl) return null;

    return (
      <div>
        <div data-testid="tools-menu">Mocked ToolsMenu</div>
        <button type="button" onClick={handleClose} data-testid="tools-backdrop">
          Close
        </button>
      </div>
    );
  }
  return MockToolsMenu;
});

const mockToolsData = {
  groups: [
    {
      name: 'Security',
      order: 1,
      applications: [
        { order: 1, name: 'AI Notebook', url: 'https://ain-int.ldttoolbox.app/assets/' },
      ],
    },
  ],
};

describe('Toolbar', () => {
  const mockMakeCall = jest.fn();

  beforeEach(() => {
    (useApiCall as jest.Mock).mockReturnValue({
      data: mockToolsData,
      loading: false,
      error: null,
      makeCall: mockMakeCall,
    });
    (useAppConfigContext as jest.Mock).mockReturnValue({
      config: { apiBaseUrl: 'http://localhost:3000/api', helperUrl: 'https://help.example.com' },
      loading: false,
      error: null,
      retry: jest.fn(),
    });
    (FetchApiService as jest.Mock).mockImplementation(() => ({
      request: jest.fn(),
    }));
    (useActiveSession as jest.Mock).mockReturnValue({
      user: { sub: 'test-sub', name: 'Test User', roles: ['User'] },
      expiredActiveSession: false,
      setExpiredActiveSession: jest.fn(),
      setUser: jest.fn(),
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('renders toolbar elements and fetches tools on mount', async () => {
    render(
      <ApiServiceContext.Provider value={new FetchApiService('http://localhost:8080')}>
        <Toolbar />
      </ApiServiceContext.Provider>,
    );
    expect(screen.getByAltText('EU LDT Toolbox')).toBeInTheDocument();
    expect(screen.getByTestId('account-button')).toBeInTheDocument();
    expect(mockMakeCall).toHaveBeenCalledWith('getTools', 'GET');

    await waitFor(() => {
      expect(screen.getByText('toolbar.buttons.tools')).toBeInTheDocument();
      expect(screen.getByTestId('settings-button')).toBeInTheDocument();
      expect(screen.getByTestId('notifications-button')).toBeInTheDocument();
      expect(screen.getByTestId('help-button')).toBeInTheDocument();
      expect(screen.getByTestId('account-button')).toBeInTheDocument();
    });
  });

  test('hides tools-related buttons when no tools are returned (false)', async () => {
    (useApiCall as jest.Mock).mockReturnValue({
      data: false,
      loading: false,
      error: null,
      makeCall: mockMakeCall,
    });
    (useAppConfigContext as jest.Mock).mockReturnValue({
      config: { apiBaseUrl: 'http://localhost:3000/api' },
      loading: false,
      error: null,
      retry: jest.fn(),
    });
    render(
      <ApiServiceContext.Provider value={new FetchApiService('http://localhost:8080')}>
        <Toolbar />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.queryByText('toolbar.buttons.tools')).not.toBeInTheDocument();
      expect(screen.queryByTestId('settings-button')).not.toBeInTheDocument();
      expect(screen.queryByTestId('notifications-button')).not.toBeInTheDocument();
      expect(screen.queryByTestId('help-button')).not.toBeInTheDocument();
      expect(screen.getByTestId('account-button')).toBeInTheDocument(); // Account button always visible
    });
  });

  test('hides tools-related buttons when no tools are returned (empty array)', async () => {
    (useApiCall as jest.Mock).mockReturnValue({
      data: { groups: [] },
      loading: false,
      error: null,
      makeCall: mockMakeCall,
    });
    (useAppConfigContext as jest.Mock).mockReturnValue({
      config: { apiBaseUrl: 'http://localhost:3000/api' },
      loading: false,
      error: null,
      retry: jest.fn(),
    });
    render(
      <ApiServiceContext.Provider value={new FetchApiService('http://localhost:8080')}>
        <Toolbar />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.queryByText('toolbar.buttons.tools')).not.toBeInTheDocument();
      expect(screen.queryByTestId('settings-button')).not.toBeInTheDocument();
      expect(screen.queryByTestId('notifications-button')).not.toBeInTheDocument();
      expect(screen.queryByTestId('help-button')).not.toBeInTheDocument();
      expect(screen.getByTestId('account-button')).toBeInTheDocument(); // Account button always visible
    });
  });

  test('hides tools-related buttons when user is null even if toolsData exists', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({
      user: null,
      expiredActiveSession: false,
      setExpiredActiveSession: jest.fn(),
      setUser: jest.fn(),
    });
    render(
      <ApiServiceContext.Provider value={new FetchApiService('http://localhost:8080')}>
        <Toolbar />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.queryByText('toolbar.buttons.tools')).not.toBeInTheDocument();
      expect(screen.queryByTestId('settings-button')).not.toBeInTheDocument();
      expect(screen.queryByTestId('notifications-button')).not.toBeInTheDocument();
      expect(screen.getByTestId('account-button')).toBeInTheDocument();
    });
  });

  test('does not display error message when tools fetch fails', async () => {
    const mockError = new Error('Failed to fetch tools');
    (useApiCall as jest.Mock).mockReturnValue({
      data: null,
      loading: false,
      error: mockError,
      makeCall: mockMakeCall,
    });
    render(
      <ApiServiceContext.Provider value={new FetchApiService('http://localhost:8080')}>
        <Toolbar />
      </ApiServiceContext.Provider>,
    );
    expect(screen.queryByText(`Error: ${mockError.message}`)).not.toBeInTheDocument();
    expect(screen.queryByText('toolbar.buttons.tools')).not.toBeInTheDocument();
  });

  test('opens account menu on user icon click', async () => {
    render(
      <ApiServiceContext.Provider value={new FetchApiService('http://localhost:8080')}>
        <Toolbar />
      </ApiServiceContext.Provider>,
    );
    const userIcon = screen.getByTestId('account-button');
    await userEvent.click(userIcon);
    expect(screen.getByTestId('account-menu')).toBeInTheDocument();

    const backdrop = screen.getByTestId('account-backdrop');
    await userEvent.click(backdrop);

    await waitFor(() => {
      expect(screen.queryByTestId('account-menu')).not.toBeInTheDocument();
    });
  });

  test('opens and closes tools menu when tools button is clicked', async () => {
    render(
      <ApiServiceContext.Provider value={new FetchApiService('http://localhost:8080')}>
        <Toolbar />
      </ApiServiceContext.Provider>,
    );

    const toolsButton = screen.getByTestId('tools-button');

    await userEvent.click(toolsButton);
    await waitFor(() => {
      expect(screen.getByTestId('tools-menu')).toBeInTheDocument();
    });

    const backdrop = screen.getByTestId('tools-backdrop');
    await userEvent.click(backdrop);

    await waitFor(() => {
      expect(screen.queryByTestId('tools-menu')).not.toBeInTheDocument();
    });
  });

  test('opens help URL in new tab when help button is clicked', async () => {
    const mockWindowOpen = jest.fn().mockReturnValue({ closed: false });
    const originalWindowOpen = globalThis.window.open;
    globalThis.window.open = mockWindowOpen as typeof globalThis.window.open;

    render(
      <ApiServiceContext.Provider value={new FetchApiService('http://localhost:8080')}>
        <Toolbar />
      </ApiServiceContext.Provider>,
    );

    const helpButton = screen.getByTestId('help-button');
    await userEvent.click(helpButton);

    expect(mockWindowOpen).toHaveBeenCalledWith('https://help.example.com', '_blank');

    globalThis.window.open = originalWindowOpen;
  });

  test('help button is not visible when helperUrl is not provided', async () => {
    (useAppConfigContext as jest.Mock).mockReturnValue({
      config: { apiBaseUrl: 'http://localhost:3000/api' },
      loading: false,
      error: null,
      retry: jest.fn(),
    });

    render(
      <ApiServiceContext.Provider value={new FetchApiService('http://localhost:8080')}>
        <Toolbar />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.queryByTestId('help-button')).not.toBeInTheDocument();
    });
  });

  test('changes icon back to outline when help window is closed', async () => {
    jest.useFakeTimers();

    const mockWindow = {
      closed: false,
    };
    const mockWindowOpen = jest.fn(() => mockWindow as Window);
    const originalWindowOpen = globalThis.window.open;
    globalThis.window.open = mockWindowOpen as typeof globalThis.window.open;

    const { rerender } = render(
      <ApiServiceContext.Provider value={new FetchApiService('http://localhost:8080')}>
        <Toolbar />
      </ApiServiceContext.Provider>,
    );

    const helpButton = screen.getByTestId('help-button');

    const { fireEvent } = await import('@testing-library/react');
    fireEvent.click(helpButton);

    await waitFor(() => {
      const helpButtonAfterClick = screen.getByTestId('help-button');
      expect(helpButtonAfterClick.querySelector('[data-testid="HelpIcon"]')).toBeInTheDocument();
    });

    mockWindow.closed = true;

    await act(async () => {
      jest.advanceTimersByTime(500);
    });

    rerender(
      <ApiServiceContext.Provider value={new FetchApiService('http://localhost:8080')}>
        <Toolbar />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      const helpButtonAfterClose = screen.getByTestId('help-button');
      expect(
        helpButtonAfterClose.querySelector('[data-testid="HelpOutlineOutlinedIcon"]'),
      ).toBeInTheDocument();
    });

    globalThis.window.open = originalWindowOpen;
    jest.useRealTimers();
  });
});
