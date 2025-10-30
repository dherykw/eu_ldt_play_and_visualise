// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { Box, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import logo from '../../assets/images/eu-ldt-toolbox.svg';
import PVButton from '../PVButton/PVButton';

function ErrorBoundaryFallback() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleReload = () => {
    globalThis.location.reload();
  };

  const handleGoHome = () => {
    navigate('/dashboard');
  };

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
          width: '779px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
        }}
      >
        <img
          src={logo}
          alt="Logo"
          style={{ width: '205px', height: '56px', marginBottom: '30px' }}
        />
        <Typography variant="h5" component="h2" gutterBottom>
          {t('errorBoundary.title')}
        </Typography>
        <Typography
          variant="body1"
          sx={{
            textAlign: 'center',
            paddingLeft: '80px',
            paddingRight: '80px',
            marginBottom: '36px',
          }}
        >
          {t('errorBoundary.message')}
        </Typography>
        <Box sx={{ mt: 3 }}>
          <PVButton onClick={handleReload} variants={{ type: 'primary', scope: 'error' }}>
            {t('errorBoundary.retryButton')}
          </PVButton>
          <PVButton onClick={handleGoHome} variants={{ type: 'secondary', scope: 'error' }}>
            {t('errorBoundary.homeButton')}
          </PVButton>
        </Box>
      </Box>
    </Box>
  );
}

export default ErrorBoundaryFallback;
