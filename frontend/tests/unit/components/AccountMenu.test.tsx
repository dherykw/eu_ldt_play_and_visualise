// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { fireEvent, render, screen } from '@testing-library/react';
import AccountMenu from '../../../src/components/AccountMenu/AccountMenu';
import { useActiveSession } from '../../../src/context/ActiveSessionContext';
import { useAppConfigContext } from '../../../src/context/AppConfigContext';

jest.mock('../../../src/context/ActiveSessionContext', () => ({
  useActiveSession: jest.fn(),
}));
jest.mock('../../../src/context/AppConfigContext', () => ({
  useAppConfigContext: jest.fn(),
}));
jest.mock('../../../src/components/LogoutDialog/LogoutDialog', () => ({
  __esModule: true,
  default: jest.fn(({ open, handleClose }) => {
    const dialogContent = open ? (
      <div data-testid="logout-dialog">
        Logout Dialog Content
        <button type="button" onClick={handleClose}>
          Close Logout Dialog
        </button>
      </div>
    ) : null;
    return dialogContent;
  }),
}));

describe('AccountMenu', () => {
  const mockHandleClose = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (useActiveSession as jest.Mock).mockReturnValue({
      user: { sub: 'test-sub', name: 'Test User', roles: ['User'] },
      expiredActiveSession: false,
      setExpiredActiveSession: jest.fn(),
      setUser: jest.fn(),
    });
    (useAppConfigContext as jest.Mock).mockReturnValue({
      config: { apiBaseUrl: 'http://localhost:3000/api' },
      loading: false,
      error: null,
      retry: jest.fn(),
    });
  });

  test('should render the AccountMenu when open', () => {
    render(<AccountMenu anchorEl={document.createElement('div')} handleClose={mockHandleClose} />);

    expect(screen.getByText('toolbar.menus.account.logout')).toBeInTheDocument();
  });

  test('should not render the AccountMenu when closed', () => {
    render(<AccountMenu anchorEl={null} handleClose={mockHandleClose} />);

    // When anchorEl is null, the Menu component itself is not rendered with role="menu"
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  test('should open the LogoutDialog and close the AccountMenu when "Logout" menu item is clicked', () => {
    render(<AccountMenu anchorEl={document.createElement('div')} handleClose={mockHandleClose} />);

    fireEvent.click(screen.getByText('toolbar.menus.account.logout'));

    expect(mockHandleClose).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('logout-dialog')).toBeInTheDocument();
  });

  test('should close the LogoutDialog when its handleClose prop is called', () => {
    render(<AccountMenu anchorEl={document.createElement('div')} handleClose={mockHandleClose} />);

    fireEvent.click(screen.getByText('toolbar.menus.account.logout'));
    expect(screen.getByTestId('logout-dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Close Logout Dialog'));
    expect(screen.queryByTestId('logout-dialog')).not.toBeInTheDocument();
  });
});
