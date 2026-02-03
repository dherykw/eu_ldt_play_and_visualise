// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import CookieOutlinedIcon from '@mui/icons-material/CookieOutlined';
import { Box, Button } from '@mui/material';
import { useTranslation } from 'react-i18next';

interface CookiePreferencesButtonProps {
  readonly onClick: () => void;
}

export default function CookiePreferencesButton({ onClick }: CookiePreferencesButtonProps) {
  const { t } = useTranslation();

  return (
    <Box
      sx={{
        position: 'fixed',
        bottom: 6,
        right: 6,
        zIndex: 1000,
      }}
    >
      <Button
        onClick={onClick}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 16px',
          backgroundColor: '#F2F4F5',
          border: 'none',
          borderRadius: '8px',
          textTransform: 'none',
          '&:hover': {
            backgroundColor: '#e8eaeb',
          },
        }}
      >
        <CookieOutlinedIcon
          sx={{
            width: '20px',
            height: '20px',
            color: '#596065',
          }}
        />
        <Box
          component="span"
          sx={{
            fontSize: '11px',
            fontWeight: 600,
            color: '#596065',
          }}
        >
          {t('domains.cookies.buttons.preferences')}
        </Box>
      </Button>
    </Box>
  );
}
