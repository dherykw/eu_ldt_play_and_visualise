import { render, screen, fireEvent } from '@testing-library/react';
import AccountMenu from '../../../src/components/AccountMenu/AccountMenu';

// Mock LogoutDialog
jest.mock('../../../src/components/LogoutDialog/LogoutDialog', () => ({
  __esModule: true,
  default: jest.fn(({ open, handleClose }) => (open ? (
    <div data-testid="logout-dialog">
      Logout Dialog Content
      <button onClick={handleClose}>Close Logout Dialog</button>
    </div>
  ) : null)),
}));

describe('AccountMenu', () => {
  const mockHandleClose = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // Test Case 1: should render the AccountMenu when open
  test('should render the AccountMenu when open', () => {
    render(<AccountMenu anchorEl={document.createElement('div')} handleClose={mockHandleClose} />);

    expect(screen.getByText('toolbar.menus.account.settings')).toBeInTheDocument();
    expect(screen.getByText('toolbar.menus.account.logout')).toBeInTheDocument();
  });

  // Test Case 2: should not render the AccountMenu when closed
  test('should not render the AccountMenu when closed', () => {
    render(<AccountMenu anchorEl={null} handleClose={mockHandleClose} />);

    // When anchorEl is null, the Menu component itself is not rendered with role="menu"
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  // Test Case 3: should call handleClose when "Settings" menu item is clicked
  test('should call handleClose when "Settings" menu item is clicked', () => {
    render(<AccountMenu anchorEl={document.createElement('div')} handleClose={mockHandleClose} />);

    fireEvent.click(screen.getByText('toolbar.menus.account.settings'));

    expect(mockHandleClose).toHaveBeenCalledTimes(1);
  });

  // Test Case 4: should open the LogoutDialog and close the AccountMenu when "Logout" menu item is clicked
  test('should open the LogoutDialog and close the AccountMenu when "Logout" menu item is clicked', () => {
    render(<AccountMenu anchorEl={document.createElement('div')} handleClose={mockHandleClose} />);

    fireEvent.click(screen.getByText('toolbar.menus.account.logout'));

    expect(mockHandleClose).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('logout-dialog')).toBeInTheDocument();
  });

  // Test Case 5: should close the LogoutDialog when its handleClose prop is called
  test('should close the LogoutDialog when its handleClose prop is called', () => {
    render(<AccountMenu anchorEl={document.createElement('div')} handleClose={mockHandleClose} />);

    fireEvent.click(screen.getByText('toolbar.menus.account.logout'));
    expect(screen.getByTestId('logout-dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Close Logout Dialog'));
    expect(screen.queryByTestId('logout-dialog')).not.toBeInTheDocument();
  });
});