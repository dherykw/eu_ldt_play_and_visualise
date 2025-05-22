import '@testing-library/jest-dom';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import ErrorPage from '../../../src/pages/ErrorPage/ErrorPage';
import { redirectToLogin } from '../../../src/services/auth.service';

jest.mock('../../../src/assets/images/eu-ldt-toolbox.svg', () => 'mocked-logo-path');

jest.mock('../../../src/services/auth.service', () => ({
  redirectToLogin: jest.fn(),
}));

describe('ErrorPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  test('should render error page with provided error code', () => {
    const errorCode = 500;
    render(<ErrorPage code={errorCode} />);

    expect(screen.getByText(`Error Code: ${errorCode}`)).toBeInTheDocument();
    expect(screen.getByText('Oops! It seems there was a server issue')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Our site is currently down for maintenance or experiencing high traffic. We apologize for the inconvenience and thank you for your patience.',
      ),
    ).toBeInTheDocument();
  });

  test('should render logo image', () => {
    render(<ErrorPage code={404} />);

    const logo = screen.getByAltText('Logo');
    expect(logo).toBeInTheDocument();
    expect(logo).toHaveAttribute('src', 'mocked-logo-path');
  });

  test('should call redirectToLogin when Return to Login Page button is clicked', () => {
    render(<ErrorPage code={503} />);

    const button = screen.getByRole('button', { name: /Return to Login Page/i });
    expect(button).toBeInTheDocument();

    fireEvent.click(button);

    expect(redirectToLogin).toHaveBeenCalledTimes(1);
  });

  test('should render correctly with different error codes', () => {
    const errorCodes = [400, 404, 500, 503];

    errorCodes.forEach((code) => {
      render(<ErrorPage code={code} />);

      expect(screen.getByText(`Error Code: ${code}`)).toBeInTheDocument();
      expect(screen.getByText('Oops! It seems there was a server issue')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Return to Login Page/i })).toBeInTheDocument();

      cleanup();
    });
  });
});
