// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import GridViewIcon from '@mui/icons-material/GridView';
import ListIcon from '@mui/icons-material/List';
import { SxProps, Theme, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { useTranslation } from 'react-i18next';

const activeBackgroundColor = '#fbe186';

const commonToggleButtonStyles: SxProps<Theme> = {
  textTransform: 'none',
  fontSize: '0.875rem',
  border: '1px solid #6F797A',
  '&.Mui-selected, &.Mui-selected:hover': {
    backgroundColor: activeBackgroundColor,
    fontWeight: 'bold',
    border: '1px solid #6F797A',
  },
  '&.Mui-disabled.Mui-selected': {
    backgroundColor: activeBackgroundColor,
  },
  color: '#221B00',
};

interface ToggleListViewProps {
  readonly onToggleView: () => void;
  readonly currentView: 'list' | 'kanban';
}

const ToggleListView = function ToggleListView({ onToggleView, currentView }: ToggleListViewProps) {
  const { t } = useTranslation();

  const handleViewChange = (
    _event: React.MouseEvent<HTMLElement>,
    newView: 'list' | 'kanban' | null,
  ) => {
    if (newView !== null) {
      onToggleView();
    }
  };

  return (
    <ToggleButtonGroup
      value={currentView}
      exclusive
      onChange={handleViewChange}
      aria-label="view toggle"
      size="small"
    >
      <ToggleButton
        value="kanban"
        aria-label={t('common.kanban_view')}
        disabled={currentView === 'kanban'}
        sx={{
          ...commonToggleButtonStyles,
          borderTopLeftRadius: '8px',
          borderBottomLeftRadius: '8px',
          padding: '10px 12px',
          color: '#221B00',
          fontWeight: 'bold',
        }}
      >
        <GridViewIcon sx={{ mr: 1 }} />
        {t('common.kanban_view')}
      </ToggleButton>

      <ToggleButton
        value="list"
        aria-label={t('common.list_view')}
        disabled={currentView === 'list'}
        sx={{
          ...commonToggleButtonStyles,
          borderTopRightRadius: '8px',
          borderBottomRightRadius: '8px',
          borderLeft: '1px solid #6F797A !important',
          padding: '10px 12px',
          color: '#221B00',
          fontWeight: 'bold',
        }}
      >
        <ListIcon sx={{ mr: 1 }} />
        {t('common.list_view')}
      </ToggleButton>
    </ToggleButtonGroup>
  );
};

export default ToggleListView;
export type { ToggleListViewProps };
