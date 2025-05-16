import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import LogoutDialog from '../../../src/components/LogoutDialog/LogoutDialog';
import { getLoginUrl, logout } from '../../../src/services/auth.service'; // <-- Import arriba

jest.mock('../../../src/services/auth.service', () => ({
  logout: jest.fn().mockResolvedValue('mockedLogoutUrl'),
  getLoginUrl: jest.fn().mockResolvedValue('mockedLoginUrl'),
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

  test('redirects to login URL when confirm button is clicked', async () => {
    Object.defineProperty(window, 'location', {
      value: { href: '' },
      writable: true,
    });

    render(<LogoutDialog open handleClose={mockHandleClose} />);
    const confirmButton = screen.getByText('dialog.logout.buttons.confirm');

    fireEvent.click(confirmButton);

    await waitFor(() => {
      expect(logout).toHaveBeenCalled();
      expect(getLoginUrl).toHaveBeenCalled();
      expect(window.location.href).toBe('mockedLoginUrl');
    });
  });
});
