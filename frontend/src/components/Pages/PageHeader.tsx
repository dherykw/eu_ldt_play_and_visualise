// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import FilterListIcon from '@mui/icons-material/FilterList';
import { Box, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import type { ReactNode } from 'react';
import PVButton from '../PVButton/PVButton';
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
  readonly titleActions?: ReactNode;
  readonly onToggleFilters?: () => void;
  readonly showFilterIcon?: boolean;
  readonly actions?: ActionButtonProps[];
  readonly onToggleView?: () => void;
  readonly currentView?: 'list' | 'kanban';
  readonly sx?: SxProps<Theme>;
}

const PageHeader = function pageHeader({
  title,
  titleActions,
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
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: titleActions ? 'space-between' : 'flex-start',
          flex: titleActions ? 1 : 'initial',
        }}
      >
        <Typography variant="h5" component="h1" sx={{ fontWeight: 'bold' }}>
          {title}
        </Typography>
        {titleActions}
      </Box>

      {onToggleView && (
        <Box sx={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)' }}>
          <ToggleListView onToggleView={onToggleView} currentView={currentView!} />
        </Box>
      )}

      {((showFilterIcon ?? false) || actions.length > 0) && (
        <Stack direction="row" spacing={1.5} alignItems="center">
          {showFilterIcon && onToggleFilters && (
            <Tooltip title="Toggle Filters">
              <IconButton
                onClick={onToggleFilters}
                sx={{ backgroundColor: '#E3E9EA', borderRadius: '8px' }}
                aria-label="toggle filters"
                size="medium"
              >
                <FilterListIcon sx={{ color: '#002C5E' }} />
              </IconButton>
            </Tooltip>
          )}

          {actions.map((action) => (
            <PVButton
              key={action.label}
              onClick={action.onClick}
              variants={{ type: 'primary', scope: 'crud' }}
              modifiers={{ disabled: !!action.disabled }}
            >
              {action.label}
            </PVButton>
          ))}
        </Stack>
      )}
    </Box>
  );
};
PageHeader.defaultProps = {
  titleActions: undefined,
  onToggleFilters: undefined,
  showFilterIcon: false,
  actions: [],
  onToggleView: undefined,
  currentView: 'list',
  sx: {},
};

export default PageHeader;
export type { ActionButtonProps, PageHeaderProps };
