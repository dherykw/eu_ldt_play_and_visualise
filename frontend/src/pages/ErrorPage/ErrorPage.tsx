// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { useTranslation } from 'react-i18next';
import logo from '../../assets/images/eu-ldt-toolbox.svg';
import PVButton from '../../components/PVButton/PVButton';
import { redirectToLogin } from '../../services/auth.service';
import './ErrorPage.scss';

interface Props {
  readonly code: number;
  readonly apiBaseUrl: string;
}

const ErrorPage = function ErrorPage({ code, apiBaseUrl }: Props) {
  const { t } = useTranslation();

  const handleClick = async () => {
    redirectToLogin(apiBaseUrl);
  };

  const errorMessages: Record<number, { title: string; description: string; summary: string }> = {
    403: {
      title: t('errorPage.unauthorized.title'),
      description: t('errorPage.unauthorized.description'),
      summary: t('errorPage.unauthorized.summary'),
    },
    500: {
      title: t('errorPage.internalServerError.title'),
      description: t('errorPage.internalServerError.description'),
      summary: t('errorPage.internalServerError.summary'),
    },
  };

  const defaultError = {
    title: t('errorPage.defaultError.title'),
    description: t('errorPage.defaultError.description'),
    summary: t('errorPage.defaultError.summary'),
  };

  const currentError = errorMessages[code] || defaultError;

  return (
    <div className="error-page-container">
      <div className="content">
        <img src={logo} alt="Logo" className="logo" />
        <h3>
          {t('errorPage.errorCode')} {code}
        </h3>
        <h2>{currentError.title}</h2>
        <p>{currentError.description}</p>
        <p className="error-summary">{currentError.summary}</p>

        <PVButton onClick={handleClick} variants={{ type: 'primary', scope: 'error' }}>
          {t('errorPage.button.continue')}
        </PVButton>
      </div>
    </div>
  );
};

export default ErrorPage;
