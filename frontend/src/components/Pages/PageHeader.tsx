// src/components/PageHeader.tsx
import FilterListIcon from '@mui/icons-material/FilterList';
import { Box, Button, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import type { ReactNode } from 'react';
import ToggleListView from './ToggleListView';

interface ActionButtonProps {
  label: string;
  onClick: () => void;
  variant?: 'text' | 'outlined' | 'contained';
  color?: 'inherit' | 'primary' | 'secondary' | 'success' | 'error' | 'info' | 'warning';
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  disabled?: boolean;
  sx?: SxProps<Theme>;
}

interface PageHeaderProps {
  readonly title: string;
  readonly onToggleFilters?: () => void;
  readonly showFilterIcon?: boolean;
  readonly actions?: ActionButtonProps[];
  readonly onToggleView?: () => void;
  readonly currentView?: 'list' | 'kanban';
  readonly sx?: SxProps<Theme>;
}

const PageHeader = function pageHeader({
  title,
  onToggleFilters,
  showFilterIcon,
  actions = [],
  onToggleView,
  currentView,
  sx,
}: PageHeaderProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingBottom: '16px',
        ...sx,
      }}
    >
      <Typography variant="h5" component="h1" sx={{ fontWeight: 'bold' }}>
        {title}
      </Typography>

      {onToggleView && <ToggleListView onToggleView={onToggleView} currentView={currentView!} />}

      {((showFilterIcon ?? false) || actions.length > 0) && (
        <Stack direction="row" spacing={1.5} alignItems="center">
          {showFilterIcon && onToggleFilters && (
            <Tooltip title="Toggle Filters">
              <IconButton onClick={onToggleFilters} aria-label="toggle filters" size="medium">
                <FilterListIcon />
              </IconButton>
            </Tooltip>
          )}

          {actions.map((action) => (
            <Tooltip key={action.label} title={action.label}>
              {action.disabled ? (
                <span>
                  <Button
                    variant={action.variant ?? 'contained'}
                    color={action.color ?? 'primary'}
                    onClick={action.onClick}
                    startIcon={action.startIcon}
                    endIcon={action.endIcon}
                    disabled={!!action.disabled}
                    sx={action.sx}
                  >
                    {action.label}
                  </Button>
                </span>
              ) : (
                <Button
                  variant={action.variant ?? 'contained'}
                  color={action.color ?? 'primary'}
                  onClick={action.onClick}
                  startIcon={action.startIcon}
                  endIcon={action.endIcon}
                  disabled={!!action.disabled}
                  sx={action.sx}
                >
                  {action.label}
                </Button>
              )}
            </Tooltip>
          ))}
        </Stack>
      )}
    </Box>
  );
};
PageHeader.defaultProps = {
  onToggleFilters: undefined,
  showFilterIcon: false,
  actions: [],
  onToggleView: undefined,
  currentView: 'list',
  sx: {},
};

export default PageHeader;
export type { ActionButtonProps, PageHeaderProps };
