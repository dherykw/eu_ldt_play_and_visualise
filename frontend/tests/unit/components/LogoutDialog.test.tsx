import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import LogoutDialog from '../../../src/components/LogoutDialog/LogoutDialog';
import { logout, redirectToLogin } from '../../../src/services/auth.service';

jest.mock('../../../src/services/auth.service', () => ({
  logout: jest.fn().mockResolvedValue(undefined),
  redirectToLogin: jest.fn().mockImplementation(() => {}),
}));

describe('LogoutDialog Component', () => {
  const mockHandleClose = jest.fn();

  beforeEach(() => {
    mockHandleClose.mockClear();
  });

  test('renders the dialog with title and body', () => {
    render(<LogoutDialog open handleClose={mockHandleClose} />);

    expect(screen.getByText('dialog.logout.title')).toBeInTheDocument();
    expect(screen.getByText('dialog.logout.body')).toBeInTheDocument();
  });

  test('calls handleClose when cancel button is clicked', () => {
    render(<LogoutDialog open handleClose={mockHandleClose} />);

    const cancelButton = screen.getByText('buttons.cancel');
    fireEvent.click(cancelButton);

    expect(mockHandleClose).toHaveBeenCalled();
  });

  test('calls logout and redirectToLogin when confirm button is clicked', async () => {
    render(<LogoutDialog open handleClose={mockHandleClose} />);
    const confirmButton = screen.getByText('dialog.logout.buttons.confirm');

    fireEvent.click(confirmButton);

    await waitFor(() => {
      expect(logout).toHaveBeenCalled();
      expect(redirectToLogin).toHaveBeenCalled();
    });
  });
});
