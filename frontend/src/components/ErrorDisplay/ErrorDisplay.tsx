// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import ErrorIcon from '@mui/icons-material/Error';
import { Box, Typography, useTheme } from '@mui/material';
import { useTranslation } from 'react-i18next';
import PVButton from '../PVButton/PVButton';

interface ErrorDisplayProps {
  readonly errorMessage: string;
}

const ErrorDisplay = function ErrorPage({ errorMessage }: ErrorDisplayProps) {
  const { t } = useTranslation();

  const handleReload = () => {
    globalThis.location.reload();
  };

  const theme = useTheme();

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        padding: 4,
        width: '100%',
        minHeight: '70vh',
      }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 1 }}>
        <ErrorIcon sx={{ color: theme.palette.error.main }} />
        <Typography sx={{ ...theme.typography.bodyMedium, color: theme.palette.error.main }}>
          {errorMessage}
        </Typography>
      </Box>
      <PVButton
        onClick={handleReload}
        variants={{ type: 'primary', scope: 'error' }}
        data-testid="filter-container-remove-button"
      >
        {t('errorBoundary.retryButton')}
      </PVButton>
    </Box>
  );
};

export default ErrorDisplay;
