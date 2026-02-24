// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { Box, Stack, Typography } from '@mui/material';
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
  readonly actions?: ActionButtonProps[];
  readonly onToggleView?: () => void;
  readonly currentView?: 'list' | 'kanban';
  readonly sx?: SxProps<Theme>;
}

const PageHeader = function pageHeader({
  title,
  actions = [],
  onToggleView,
  currentView,
  sx,
}: PageHeaderProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        paddingBottom: '16px',
        gap: 2,
        ...sx,
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Typography
          variant="h5"
          component="h1"
          sx={{
            fontWeight: 'bold',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            minWidth: 0,
          }}
        >
          {title}
        </Typography>

        {onToggleView && <ToggleListView onToggleView={onToggleView} currentView={currentView!} />}

        {actions.length > 0 && (
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ flexShrink: 0 }}>
            {actions.map((action) => (
              <PVButton
                key={action.label}
                onClick={action.onClick}
                variants={{ type: 'primary', scope: 'crud' }}
                modifiers={{ disabled: !!action.disabled }}
                startIcon={action.startIcon}
              >
                {action.label}
              </PVButton>
            ))}
          </Stack>
        )}
      </Box>
      <Box sx={{ borderBottom: '1px solid rgba(102, 112, 128, 0.10)' }}></Box>
    </Box>
  );
};
PageHeader.defaultProps = {
  actions: [],
  onToggleView: undefined,
  currentView: 'list',
  sx: {},
};

export default PageHeader;
export type { ActionButtonProps, PageHeaderProps };
