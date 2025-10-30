// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Toolbar from '../../../src/components/Toolbar/Toolbar';
import useApiCall from '../../../src/hooks/useApiCall';
import { FetchApiService } from '../../../src/services/api';
import { ApiServiceContext } from '../../../src/context/ApiServiceContext';

jest.mock('../../../src/hooks/useApiCall');
jest.mock('../../../src/services/api/FetchApiService');
jest.mock('../../../src/assets/images/eu-ldt-toolbox.svg', () => 'logo.svg');
jest.mock('../../../src/components/AccountMenu/AccountMenu', () => {
  function MockAccountMenu() {
    return <div data-testid="account-menu">Mocked AccountMenu</div>;
  }
  return MockAccountMenu;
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
    (FetchApiService as jest.Mock).mockImplementation(() => ({
      request: jest.fn(),
    }));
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
    expect(screen.getByTestId('account-menu')).toBeInTheDocument();
    expect(mockMakeCall).toHaveBeenCalledWith('getTools', 'GET');

    await waitFor(() => {
      expect(screen.getByText('toolbar.buttons.tools')).toBeInTheDocument();
      expect(screen.getByTestId('settings-button')).toBeInTheDocument();
      expect(screen.getByTestId('help-button')).toBeInTheDocument();
      expect(screen.getByTestId('notifications-button')).toBeInTheDocument();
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
    render(
      <ApiServiceContext.Provider value={new FetchApiService('http://localhost:8080')}>
        <Toolbar />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.queryByText('toolbar.buttons.tools')).not.toBeInTheDocument();
      expect(screen.queryByTestId('settings-button')).not.toBeInTheDocument();
      expect(screen.queryByTestId('help-button')).not.toBeInTheDocument();
      expect(screen.queryByTestId('notifications-button')).not.toBeInTheDocument();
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
    render(
      <ApiServiceContext.Provider value={new FetchApiService('http://localhost:8080')}>
        <Toolbar />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.queryByText('toolbar.buttons.tools')).not.toBeInTheDocument();
      expect(screen.queryByTestId('settings-button')).not.toBeInTheDocument();
      expect(screen.queryByTestId('help-button')).not.toBeInTheDocument();
      expect(screen.queryByTestId('notifications-button')).not.toBeInTheDocument();
      expect(screen.getByTestId('account-button')).toBeInTheDocument(); // Account button always visible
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
  });
});
