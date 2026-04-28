// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import '@testing-library/jest-dom';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ReactNode } from 'react';
import { APP_ROUTES } from '../../../src/config/routes.const';
import { AppConfigProvider } from '../../../src/context/AppConfigContext';
import * as useAppConfigHook from '../../../src/hooks/useAppConfig';
import ErrorPage from '../../../src/pages/ErrorPage/ErrorPage';
import { redirectToLogin } from '../../../src/services/auth.service';

jest.mock('../../../src/assets/images/eu-ldt-toolbox.svg', () => ({
  __esModule: true,
  default: 'mocked-logo-path',
}));

jest.mock('../../../src/services/auth.service', () => ({
  redirectToLogin: jest.fn(),
}));

const MOCK_API_BASE_URL = 'http://localhost:3000/api';

const renderWithProvider = (ui: ReactNode, supportUrl = '') => {
  jest.spyOn(useAppConfigHook, 'useAppConfig').mockReturnValue({
    config: { apiBaseUrl: MOCK_API_BASE_URL, supportUrl },
    loading: false,
    error: null,
    retry: jest.fn(),
  });

  return render(<AppConfigProvider>{ui}</AppConfigProvider>);
};

describe('ErrorPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Object.defineProperty(globalThis, 'location', {
      value: { href: '', origin: 'http://localhost:3000' },
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    cleanup();
  });

  test('should render error page with 403 error code and unauthorized message', () => {
    const errorCode = 403;
    renderWithProvider(<ErrorPage code={errorCode} apiBaseUrl={MOCK_API_BASE_URL} />);

    expect(screen.getByText(`errorPage.errorCode ${errorCode}`)).toBeInTheDocument();
    expect(screen.getByText('errorPage.unauthorized.title')).toBeInTheDocument();
    expect(screen.getByText('errorPage.unauthorized.description')).toBeInTheDocument();
    expect(screen.getByText('errorPage.unauthorized.summary')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'errorPage.button.loginToAccess' }),
    ).toBeInTheDocument();
  });

  test('should render error page with 500 error code and server error message', () => {
    const errorCode = 500;
    renderWithProvider(<ErrorPage code={errorCode} apiBaseUrl={MOCK_API_BASE_URL} />);

    expect(screen.getByText(`errorPage.errorCode ${errorCode}`)).toBeInTheDocument();
    expect(screen.getByText('errorPage.internalServerError.title')).toBeInTheDocument();
    expect(screen.getByText('errorPage.internalServerError.description')).toBeInTheDocument();
    expect(screen.getByText('errorPage.internalServerError.summary')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'errorPage.button.returnToLoginPage' }),
    ).toBeInTheDocument();
  });

  test('should render error page with 404 error code and not found message', () => {
    const errorCode = 404;
    renderWithProvider(<ErrorPage code={errorCode} apiBaseUrl={MOCK_API_BASE_URL} />);

    expect(screen.getByText(`errorPage.errorCode ${errorCode}`)).toBeInTheDocument();
    expect(screen.getByText('errorPage.notFound.title')).toBeInTheDocument();
    expect(screen.getByText('errorPage.notFound.description')).toBeInTheDocument();
    expect(screen.getByText('errorPage.notFound.summary')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'errorPage.button.returnToDashboard' }),
    ).toBeInTheDocument();
  });

  test('should render error page with 503 error code and service unavailable message', () => {
    const errorCode = 503;
    renderWithProvider(<ErrorPage code={errorCode} apiBaseUrl={MOCK_API_BASE_URL} />);

    expect(screen.getByText(`errorPage.errorCode ${errorCode}`)).toBeInTheDocument();
    expect(screen.getByText('errorPage.serviceUnavailable.title')).toBeInTheDocument();
    expect(screen.getByText('errorPage.serviceUnavailable.description')).toBeInTheDocument();
    expect(screen.getByText('errorPage.serviceUnavailable.summary')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'errorPage.button.returnToDashboard' }),
    ).toBeInTheDocument();
  });

  test('should render error page with default error message for unknown error codes', () => {
    const errorCode = 999;
    renderWithProvider(<ErrorPage code={errorCode} apiBaseUrl={MOCK_API_BASE_URL} />);

    expect(screen.getByText(`errorPage.errorCode ${errorCode}`)).toBeInTheDocument();
    expect(screen.getByText('errorPage.defaultError.title')).toBeInTheDocument();
    expect(screen.getByText('errorPage.defaultError.description')).toBeInTheDocument();
    expect(screen.getByText('errorPage.defaultError.summary')).toBeInTheDocument();
  });

  test('should render logo image', () => {
    renderWithProvider(<ErrorPage code={404} apiBaseUrl={MOCK_API_BASE_URL} />);

    const logo = screen.getByAltText('Logo');
    expect(logo).toBeInTheDocument();
    expect(logo).toHaveAttribute('src', 'mocked-logo-path');
  });

  test('should call redirectToLogin when Login to access button is clicked (403)', () => {
    renderWithProvider(<ErrorPage code={403} apiBaseUrl={MOCK_API_BASE_URL} />);

    const button = screen.getByRole('button', { name: 'errorPage.button.loginToAccess' });
    expect(button).toBeInTheDocument();

    fireEvent.click(button);

    expect(redirectToLogin).toHaveBeenCalledWith(MOCK_API_BASE_URL);
  });

  test('should call redirectToLogin when Return to Login Page button is clicked (500)', () => {
    renderWithProvider(<ErrorPage code={500} apiBaseUrl={MOCK_API_BASE_URL} />);

    const button = screen.getByRole('button', { name: 'errorPage.button.returnToLoginPage' });
    expect(button).toBeInTheDocument();

    fireEvent.click(button);

    expect(redirectToLogin).toHaveBeenCalledWith(MOCK_API_BASE_URL);
  });

  test('should navigate to dashboard when Return to dashboard button is clicked (404)', () => {
    renderWithProvider(<ErrorPage code={404} apiBaseUrl={MOCK_API_BASE_URL} />);

    const button = screen.getByRole('button', { name: 'errorPage.button.returnToDashboard' });
    expect(button).toBeInTheDocument();

    fireEvent.click(button);

    expect(globalThis.location.href).toBe(`http://localhost:3000${APP_ROUTES.MAPS_VISUALISATION}`);
    expect(redirectToLogin).not.toHaveBeenCalled();
  });

  test('should navigate to dashboard when Return to dashboard button is clicked (503)', () => {
    renderWithProvider(<ErrorPage code={503} apiBaseUrl={MOCK_API_BASE_URL} />);

    const button = screen.getByRole('button', { name: 'errorPage.button.returnToDashboard' });
    expect(button).toBeInTheDocument();

    fireEvent.click(button);

    expect(globalThis.location.href).toBe(`http://localhost:3000${APP_ROUTES.MAPS_VISUALISATION}`);
    expect(redirectToLogin).not.toHaveBeenCalled();
  });

  test('should call redirectToLogin when button is clicked for unknown error code', () => {
    renderWithProvider(<ErrorPage code={999} apiBaseUrl={MOCK_API_BASE_URL} />);

    const button = screen.getByRole('button', { name: 'errorPage.button.returnToLoginPage' });
    expect(button).toBeInTheDocument();

    fireEvent.click(button);

    expect(redirectToLogin).toHaveBeenCalledWith(MOCK_API_BASE_URL);
  });

  test('should render error summary', () => {
    renderWithProvider(<ErrorPage code={403} apiBaseUrl={MOCK_API_BASE_URL} />);

    const summaryElement = screen.getByText('errorPage.unauthorized.summary');
    expect(summaryElement).toBeInTheDocument();
  });

  test('should not render support message when supportUrl is empty', () => {
    renderWithProvider(<ErrorPage code={403} apiBaseUrl={MOCK_API_BASE_URL} />, '');

    expect(screen.queryByText('errorPage.support.message')).not.toBeInTheDocument();
    expect(screen.queryByText('errorPage.support.linkText')).not.toBeInTheDocument();
  });

  test('should not render support message when config is null', () => {
    jest.spyOn(useAppConfigHook, 'useAppConfig').mockReturnValue({
      config: null,
      loading: false,
      error: null,
      retry: jest.fn(),
    });

    render(
      <AppConfigProvider>
        <ErrorPage code={403} apiBaseUrl={MOCK_API_BASE_URL} />
      </AppConfigProvider>,
    );

    expect(screen.queryByText('errorPage.support.message')).not.toBeInTheDocument();
    expect(screen.queryByText('errorPage.support.linkText')).not.toBeInTheDocument();
  });

  test('should render support message with link when supportUrl is provided', () => {
    const supportUrl = 'https://support.example.com';
    renderWithProvider(<ErrorPage code={403} apiBaseUrl={MOCK_API_BASE_URL} />, supportUrl);

    const supportMessage = screen.getByText((_content, element) => {
      return (
        element?.tagName === 'P' &&
        (element?.textContent?.includes('errorPage.support.message') ?? false)
      );
    });
    expect(supportMessage).toBeInTheDocument();
    expect(supportMessage).toHaveTextContent('errorPage.support.message');
    expect(supportMessage).toHaveTextContent('errorPage.support.linkText');
    expect(supportMessage).toHaveTextContent('errorPage.support.messageSuffix');

    const supportLink = screen.getByRole('link', { name: 'errorPage.support.linkText' });
    expect(supportLink).toBeInTheDocument();
    expect(supportLink).toHaveAttribute('href', supportUrl);
    expect(supportLink).toHaveAttribute('target', '_blank');
    expect(supportLink).toHaveAttribute('rel', 'noopener noreferrer');
  });

  test('should render correctly with all supported error codes', () => {
    const supportedErrorCodes = [403, 404, 500, 503];

    supportedErrorCodes.forEach((code) => {
      renderWithProvider(<ErrorPage code={code} apiBaseUrl={MOCK_API_BASE_URL} />);

      expect(screen.getByText(`errorPage.errorCode ${code}`)).toBeInTheDocument();
      expect(screen.getByRole('button')).toBeInTheDocument();

      cleanup();
    });
  });
});
