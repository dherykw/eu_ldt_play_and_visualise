// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { Box } from '@mui/material';
import { useTranslation } from 'react-i18next';
import PVButton from '../PVButton/PVButton';

interface FilterPanelActionsProps {
  readonly onReset: () => void;
  readonly onApply: () => void;
  readonly disabled: boolean;
}

function FilterPanelActions({ onReset, onApply, disabled }: FilterPanelActionsProps) {
  const { t } = useTranslation();

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'flex-end',
        gap: '16px',
      }}
    >
      <Box sx={{ '& button': { border: 'none' } }}>
        <PVButton
          onClick={onReset}
          variants={{ type: 'secondary', scope: 'crud' }}
          modifiers={{ disabled }}
        >
          {t('common.reset')}
        </PVButton>
      </Box>
      <Box>
        <PVButton
          onClick={onApply}
          variants={{ type: 'primary', scope: 'crud' }}
          modifiers={{ disabled }}
        >
          {t('common.apply')}
        </PVButton>
      </Box>
    </Box>
  );
}

export default FilterPanelActions;
