import { render, screen, fireEvent } from '@testing-library/react';
import AccountMenu from '../../../src/components/AccountMenu/AccountMenu';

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
  });

  test('should render the AccountMenu when open', () => {
    render(<AccountMenu anchorEl={document.createElement('div')} handleClose={mockHandleClose} />);

    expect(screen.getByText('toolbar.menus.account.settings')).toBeInTheDocument();
    expect(screen.getByText('toolbar.menus.account.logout')).toBeInTheDocument();
  });

  test('should not render the AccountMenu when closed', () => {
    render(<AccountMenu anchorEl={null} handleClose={mockHandleClose} />);

    // When anchorEl is null, the Menu component itself is not rendered with role="menu"
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  test('should call handleClose when "Settings" menu item is clicked', () => {
    render(<AccountMenu anchorEl={document.createElement('div')} handleClose={mockHandleClose} />);

    fireEvent.click(screen.getByText('toolbar.menus.account.settings'));

    expect(mockHandleClose).toHaveBeenCalledTimes(1);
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
