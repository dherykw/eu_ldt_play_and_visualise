// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import '@testing-library/jest-dom';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import ErrorPage from '../../../src/pages/ErrorPage/ErrorPage';
import { redirectToLogin } from '../../../src/services/auth.service';

jest.mock('../../../src/assets/images/eu-ldt-toolbox.svg', () => 'mocked-logo-path');

jest.mock('../../../src/services/auth.service', () => ({
  redirectToLogin: jest.fn(),
}));

const MOCK_API_BASE_URL = 'http://localhost:3000/api';

describe('ErrorPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  test('should render error page with 403 error code and unauthorized message', () => {
    const errorCode = 403;
    render(<ErrorPage code={errorCode} apiBaseUrl={MOCK_API_BASE_URL} />);

    expect(screen.getByText(`errorPage.errorCode ${errorCode}`)).toBeInTheDocument();
    expect(screen.getByText('errorPage.unauthorized.title')).toBeInTheDocument();
    expect(screen.getByText('errorPage.unauthorized.description')).toBeInTheDocument();
    expect(screen.getByText('errorPage.unauthorized.summary')).toBeInTheDocument();
  });

  test('should render error page with 500 error code and server error message', () => {
    const errorCode = 500;
    render(<ErrorPage code={errorCode} apiBaseUrl={MOCK_API_BASE_URL} />);

    expect(screen.getByText(`errorPage.errorCode ${errorCode}`)).toBeInTheDocument();
    expect(screen.getByText('errorPage.internalServerError.title')).toBeInTheDocument();
    expect(screen.getByText('errorPage.internalServerError.description')).toBeInTheDocument();
    expect(screen.getByText('errorPage.internalServerError.summary')).toBeInTheDocument();
  });

  test('should render error page with default error message for unknown error codes', () => {
    const errorCode = 404; // This should use the default error message
    render(<ErrorPage code={errorCode} apiBaseUrl={MOCK_API_BASE_URL} />);

    expect(screen.getByText(`errorPage.errorCode ${errorCode}`)).toBeInTheDocument();
    expect(screen.getByText('errorPage.defaultError.title')).toBeInTheDocument();
    expect(screen.getByText('errorPage.defaultError.description')).toBeInTheDocument();
    expect(screen.getByText('errorPage.defaultError.summary')).toBeInTheDocument();
  });

  test('should render logo image', () => {
    render(<ErrorPage code={404} apiBaseUrl={MOCK_API_BASE_URL} />);

    const logo = screen.getByAltText('Logo');
    expect(logo).toBeInTheDocument();
    expect(logo).toHaveAttribute('src', 'mocked-logo-path');
  });

  test('should call redirectToLogin when Return to Login Page button is clicked', () => {
    render(<ErrorPage code={503} apiBaseUrl={MOCK_API_BASE_URL} />);

    const button = screen.getByRole('button', { name: 'errorPage.button.continue' });
    expect(button).toBeInTheDocument();

    fireEvent.click(button);

    expect(redirectToLogin).toHaveBeenCalledWith(MOCK_API_BASE_URL);
  });

  test('should render error summary with specific CSS class', () => {
    render(<ErrorPage code={403} apiBaseUrl={MOCK_API_BASE_URL} />);

    const summaryElement = screen.getByText('errorPage.unauthorized.summary');
    expect(summaryElement).toBeInTheDocument();
    expect(summaryElement).toHaveClass('error-summary');
  });

  test('should render correctly with all supported error codes', () => {
    const supportedErrorCodes = [403, 500];

    supportedErrorCodes.forEach((code) => {
      render(<ErrorPage code={code} apiBaseUrl={MOCK_API_BASE_URL} />);

      expect(screen.getByText(`errorPage.errorCode ${code}`)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'errorPage.button.continue' })).toBeInTheDocument();

      cleanup();
    });
  });

  test('should handle button click correctly', () => {
    render(<ErrorPage code={500} apiBaseUrl={MOCK_API_BASE_URL} />);

    const button = screen.getByRole('button', { name: 'errorPage.button.continue' });

    fireEvent.click(button);

    expect(redirectToLogin).toHaveBeenCalledTimes(1);
    expect(redirectToLogin).toHaveBeenCalledWith(MOCK_API_BASE_URL);
  });
});
