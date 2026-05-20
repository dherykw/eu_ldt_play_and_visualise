// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { Box, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import logo from '../../assets/images/eu-ldt-toolbox.svg';
import PVButton from '../../components/PVButton/PVButton';
import { APP_ROUTES } from '../../config/routes.const';
import { useAppConfigContext } from '../../context/AppConfigContext';
import { redirectToLogin } from '../../services/auth.service';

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
    400: createErrorConfig('notFound', 'returnToDashboard', 'dashboard'),
    401: createErrorConfig('unauthorized', 'loginToAccess', 'login'),
    403: createErrorConfig('unauthorized', 'loginToAccess', 'login'),
    404: createErrorConfig('notFound', 'returnToDashboard', 'dashboard'),
    500: createErrorConfig('internalServerError', 'returnToLoginPage', 'login'),
    503: createErrorConfig('serviceUnavailable', 'returnToDashboard', 'dashboard'),
  };

  const defaultError: ErrorConfig = createErrorConfig('defaultError', 'returnToLoginPage', 'login');

  const currentError = errorMessages[code] || defaultError;
  const supportUrl = config?.supportUrl;

  return (
    <Box
      sx={{
        width: '100%',
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
      }}
    >
      <Box
        sx={{
          height: '436px',
          maxWidth: '900px',
          width: '90%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
          textAlign: 'center',
        }}
      >
        <Box
          component="img"
          src={logo}
          alt="Logo"
          sx={{ width: '205px', height: '56px', marginBottom: '30px' }}
        />
        <Typography
          component="h3"
          sx={{ fontSize: '24px', fontWeight: 700, fontStyle: 'normal', margin: '0 0 10px 0' }}
        >
          {t('errorPage.errorCode')} {code}
        </Typography>
        <Typography
          component="h2"
          sx={{ fontSize: '32px', fontWeight: 700, fontStyle: 'normal', margin: '0 0 15px 0' }}
        >
          {currentError.title}
        </Typography>
        <Typography sx={{ textAlign: 'center', margin: 0 }}>{currentError.description}</Typography>
        {currentError.summary && (
          <Typography sx={{ textAlign: 'center', margin: 0, marginBottom: '40px' }}>
            {currentError.summary}
          </Typography>
        )}

        <PVButton onClick={handleClick} variants={{ type: 'primary', scope: 'error' }}>
          {currentError.buttonText}
        </PVButton>

        {supportUrl && (
          <Typography
            sx={{
              marginTop: '20px',
              fontSize: '14px',
              fontWeight: 400,
              color: 'rgba(0, 0, 0, 0.87)',
              textAlign: 'center',
            }}
          >
            {t('errorPage.support.message')}
            <Box
              component="a"
              href={supportUrl}
              target="_blank"
              rel="noopener noreferrer"
              sx={{
                color: 'rgba(0, 0, 0, 0.87)',
                textDecoration: 'underline',
                cursor: 'pointer',
                '&:hover': { color: 'rgba(0, 0, 0, 0.6)' },
              }}
            >
              {t('errorPage.support.linkText')}
            </Box>
            {t('errorPage.support.messageSuffix')}
          </Typography>
        )}
      </Box>
    </Box>
  );
};

export default ErrorPage;
