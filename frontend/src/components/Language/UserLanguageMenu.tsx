// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Button, Menu, MenuItem } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES } from '../../i18n/constants';

const LANGUAGE_LABELS: Record<string, string> = {
  'en-GB': 'GB',
  'es-ES': 'ES',
  'fr-FR': 'FR',
  'de-DE': 'DE',
};

export default function UserLanguageMenu() {
  const { i18n } = useTranslation();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  const handleSelect = (lng: string) => {
    i18n.changeLanguage(lng);
    setAnchorEl(null);
  };

  const currentLabel =
    LANGUAGE_LABELS[i18n.language] ?? i18n.language.substring(0, 2).toUpperCase();

  return (
    <>
      <Button
        onClick={(e) => setAnchorEl(e.currentTarget)}
        data-testid="language-button"
        sx={{ minWidth: 'unset', fontWeight: 'bold', color: '#6F797A' }}
      >
        {currentLabel}
      </Button>
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        transformOrigin={{ horizontal: 'left', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'left', vertical: 'bottom' }}
      >
        {SUPPORTED_LANGUAGES.map((lng) => (
          <MenuItem key={lng} selected={i18n.language === lng} onClick={() => handleSelect(lng)}>
            {LANGUAGE_LABELS[lng]}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
