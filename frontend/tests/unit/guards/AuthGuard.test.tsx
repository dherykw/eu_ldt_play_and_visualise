import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import SessionExpiredDialog from '../../../src/components/SessionExpiredDialog';
import { getLoginUrl } from '../../../src/services/auth.service';

jest.mock('../../../src/services/auth.service', () => ({
  getLoginUrl: jest.fn().mockResolvedValue('http://example.com/login'),
}));

describe('SessionExpiredDialog', () => {
  test('renders dialog when open is true', () => {
    render(<SessionExpiredDialog open={true} />);

    expect(screen.getByText('Your session expired')).toBeInTheDocument();

    expect(
      screen.getByText((content) =>
        content.includes('Your session has expired due to inactivity.')
      )
    ).toBeInTheDocument();

    expect(screen.getByRole('button', { name: /login again/i })).toBeInTheDocument();
  });

  test('does not render dialog when open is false', () => {
    render(<SessionExpiredDialog open={false} />);

    expect(screen.queryByText('Your session expired')).not.toBeInTheDocument();
  });

  test('redirects to login when "Login again" is clicked', async () => {
    render(<SessionExpiredDialog open={true} />);

    const loginButton = screen.getByRole('button', { name: /login again/i });
    fireEvent.click(loginButton);

    expect(getLoginUrl).toHaveBeenCalled();
    // Aquí podrías agregar más lógica si quieres simular la redirección
  });
});
