import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import SessionExpiredDialog from '../../../src/components/SessionExpiredDialog';
import * as authService from '../../../src/services/auth.service';

jest.mock('../../../src/config/config.const', () => 'http://localhost:3000');

describe('SessionExpiredDialog component', () => {
  beforeEach(() => {
    jest.spyOn(authService, 'getLoginUrl').mockResolvedValue('https://login.url');
    delete window.location;
    window.location = { href: '' } as any;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should render dialog with correct text when open is true', () => {
    render(<SessionExpiredDialog open={true} />);
    expect(screen.getByText('Your session expired')).toBeInTheDocument();
    expect(screen.getByText(/Your session has expired due to inactivity/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Login again/i })).toBeInTheDocument();
  });

  it('should not render dialog when open is false', () => {
    render(<SessionExpiredDialog open={false} />);
    expect(screen.queryByText('Your session expired')).not.toBeInTheDocument();
  });

  it('should redirect to login url when button is clicked', async () => {
    render(<SessionExpiredDialog open={true} />);
    const button = screen.getByRole('button', { name: /Login again/i });

    fireEvent.click(button);

    await Promise.resolve();

    expect(window.location.href).toBe('https://login.url');
  });
});
