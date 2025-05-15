import { render, screen, fireEvent } from '@testing-library/react';
import LogoutDialog from '../../../src/components/LogoutDialog/LogoutDialog';

jest.mock('../../../src/services/auth.service', () => ({
  logout: jest.fn().mockResolvedValue('mockedLogoutUrl'),
}));

// Mock the translation hook
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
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

  test.todo('redirects to logout URL when confirm button is clicked');
});
