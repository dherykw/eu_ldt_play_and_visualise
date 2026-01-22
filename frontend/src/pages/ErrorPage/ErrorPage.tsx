// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { useTranslation } from 'react-i18next';
import logo from '../../assets/images/eu-ldt-toolbox.svg';
import PVButton from '../../components/PVButton/PVButton';
import { redirectToLogin } from '../../services/auth.service';
import { APP_ROUTES } from '../../config/routes.const';
import { useAppConfigContext } from '../../context/AppConfigContext';
import './ErrorPage.scss';

interface Props {
  readonly code: number;
  readonly apiBaseUrl: string;
}

type ErrorAction = 'login' | 'dashboard';

interface ErrorConfig {
  title: string;
  description: string;
  summary: string;
  buttonText: string;
  action: ErrorAction;
}

const ErrorPage = function ErrorPage({ code, apiBaseUrl }: Props) {
  const { t } = useTranslation();
  const { config } = useAppConfigContext();

  const handleClick = async () => {
    const currentError = errorMessages[code] || defaultError;
    if (currentError.action === 'dashboard') {
      globalThis.location.href = `${globalThis.location.origin}${APP_ROUTES.MAPS_VISUALISATION}`;
    } else {
      redirectToLogin(apiBaseUrl);
    }
  };

  const createErrorConfig = (
    errorType: string,
    buttonKey: string,
    action: ErrorAction,
  ): ErrorConfig => ({
    title: t(`errorPage.${errorType}.title`),
    description: t(`errorPage.${errorType}.description`),
    summary: t(`errorPage.${errorType}.summary`),
    buttonText: t(`errorPage.button.${buttonKey}`),
    action,
  });

  const errorMessages: Record<number, ErrorConfig> = {
    403: createErrorConfig('unauthorized', 'loginToAccess', 'login'),
    404: createErrorConfig('notFound', 'returnToDashboard', 'dashboard'),
    500: createErrorConfig('internalServerError', 'returnToLoginPage', 'login'),
    503: createErrorConfig('serviceUnavailable', 'returnToDashboard', 'dashboard'),
  };

  const defaultError: ErrorConfig = createErrorConfig('defaultError', 'returnToLoginPage', 'login');

  const currentError = errorMessages[code] || defaultError;
  const supportUrl = config?.supportUrl;

  return (
    <div className="error-page-container">
      <div className="content">
        <img src={logo} alt="Logo" className="logo" />
        <h3>
          {t('errorPage.errorCode')} {code}
        </h3>
        <h2>{currentError.title}</h2>
        <p>{currentError.description}</p>
        {currentError.summary && <p className="error-summary">{currentError.summary}</p>}

        <PVButton onClick={handleClick} variants={{ type: 'primary', scope: 'error' }}>
          {currentError.buttonText}
        </PVButton>

        {supportUrl && (
          <p className="support-message">
            {t('errorPage.support.message')}
            <a href={supportUrl} target="_blank" rel="noopener noreferrer" className="support-link">
              {t('errorPage.support.linkText')}
            </a>
            {t('errorPage.support.messageSuffix')}
          </p>
        )}
      </div>
    </div>
  );
};

export default ErrorPage;
