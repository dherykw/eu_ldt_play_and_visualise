import { ToggleButtonGroup, ToggleButton, SxProps, Theme } from '@mui/material';
import ListIcon from '@mui/icons-material/List';
import GridViewIcon from '@mui/icons-material/GridView';
import { useTranslation } from 'react-i18next';

const activeBackgroundColor = '#fbe186';

const commonToggleButtonStyles: SxProps<Theme> = {
  textTransform: 'none',
  fontSize: '0.875rem',
  '&.Mui-selected, &.Mui-selected:hover': {
    backgroundColor: activeBackgroundColor,
    color: 'black',
    fontWeight: 'bold',
  },
  '&.Mui-disabled.Mui-selected': {
    backgroundColor: activeBackgroundColor,
    color: 'rgba(0, 0, 0, 0.5)',
    fontWeight: 'bold',
  },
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
