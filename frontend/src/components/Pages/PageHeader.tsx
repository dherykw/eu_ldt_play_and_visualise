// src/components/PageHeader.tsx
import type { ReactNode } from 'react';
import { Box, Typography, Button, IconButton, Stack, Tooltip } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import FilterListIcon from '@mui/icons-material/FilterList';
import ListIcon from '@mui/icons-material/List';
import DashboardIcon from '@mui/icons-material/Dashboard';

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
  title: string;
  onToggleFilters?: () => void; // The filter button will be displayed if this prop is present
  actions?: ActionButtonProps[];
  onToggleView?: () => void; // The view toggle buttons will be displayed if this prop is present
  currentView?: 'list' | 'kanban';
  sx?: SxProps<Theme>;
}

/**
 * PageHeader component. Displays a title on the left,
 * and an optional filter toggle button followed by action buttons on the right.
 */
const PageHeader = function pageHeader({
  title,
  onToggleFilters,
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
        justifyContent: 'space-between', // Keeps the title on the left and the control group on the right
        py: 2, // Padding vertical
        mb: 3, // Margen inferior
        ...sx,
      }}
    >
      {/* Left section: Title ONLY */}
      <Typography variant="h5" component="h1" sx={{ fontWeight: 'bold' }}>
        {title}
      </Typography>

      {/* Central section: View Toggle Buttons - Renders if onToggleView is provided */}
      {onToggleView && (
        <Stack
          direction="row"
          spacing={1}
          alignItems="center"
          sx={{ flexGrow: 1, justifyContent: 'center' }}
        >
          <Tooltip title="List View">
            <span>
              <IconButton
                onClick={currentView === 'kanban' ? onToggleView : undefined}
                aria-label="list view"
                size="medium"
                color={currentView === 'list' ? 'primary' : 'default'}
                disabled={currentView === 'list'}
                sx={
                  currentView === 'list'
                    ? { color: 'primary.main', '&.Mui-disabled': { color: 'primary.main' } }
                    : {}
                }
              >
                <ListIcon />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Kanban View">
            <span>
              <IconButton
                onClick={currentView === 'list' ? onToggleView : undefined}
                aria-label="kanban view"
                size="medium"
                color={currentView === 'kanban' ? 'primary' : 'default'}
                disabled={currentView === 'kanban'}
                sx={
                  currentView === 'kanban'
                    ? { color: 'primary.main', '&.Mui-disabled': { color: 'primary.main' } }
                    : {}
                }
              >
                <DashboardIcon />
              </IconButton>
            </span>
          </Tooltip>
        </Stack>
      )}

      {/* Right section: Filter Button (if any) AND Action Buttons (if any) */}
      {(onToggleFilters || actions.length > 0) && (
        <Stack direction="row" spacing={1.5} alignItems="center">
          {/* Filter Toggle Button - Renders if onToggleFilters is provided */}
          {onToggleFilters && (
            <Tooltip title="Toggle Filters">
              <IconButton onClick={onToggleFilters} aria-label="toggle filters" size="medium">
                <FilterListIcon />
              </IconButton>
            </Tooltip>
          )}

          {/* Action Buttons - Renders if actions array has items */}
          {actions.map((action) => (
            <Tooltip key={action.label} title={action.label}>
              {action.disabled ? (
                <span>
                  <Button
                    variant={action.variant || 'contained'}
                    color={action.color || 'primary'}
                    onClick={action.onClick}
                    startIcon={action.startIcon}
                    endIcon={action.endIcon}
                    disabled={action.disabled || false}
                    sx={action.sx}
                  >
                    {action.label}
                  </Button>
                </span>
              ) : (
                <Button
                  variant={action.variant || 'contained'}
                  color={action.color || 'primary'}
                  onClick={action.onClick}
                  startIcon={action.startIcon}
                  endIcon={action.endIcon}
                  disabled={action.disabled || false}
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
  actions: [],
  onToggleView: undefined,
  currentView: 'list',
  sx: {},
};

export default PageHeader;
export type { ActionButtonProps, PageHeaderProps };
