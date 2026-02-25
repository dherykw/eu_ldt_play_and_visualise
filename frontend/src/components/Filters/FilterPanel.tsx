// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import ClearIcon from '@mui/icons-material/Clear';
import { IconButton, Paper } from '@mui/material';
import React from 'react';

interface FilterPanelProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly children: React.ReactNode;
}

function FilterPanel({ open, onClose, children }: FilterPanelProps) {
  if (!open) return null;

  return (
    <Paper
      sx={{
        position: 'absolute',
        top: '60px',
        left: 0,
        width: { xs: '100%', sm: '520px', md: '700px' },
        maxWidth: '700px',
        height: 'auto',
        minHeight: { xs: 'auto', md: '257px' },
        borderRadius: '16px',
        backgroundColor: '#FCFCFC',
        paddingTop: '60px',
        paddingLeft: '24px',
        paddingRight: '24px',
        paddingBottom: '24px',
        zIndex: 1000,
        boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.30), 0 2px 6px 2px rgba(0, 0, 0, 0.15)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '24px',
      }}
      data-testid="filters-panel"
    >
      <IconButton
        onClick={onClose}
        sx={{
          position: 'absolute',
          top: '16px',
          right: '16px',
        }}
        data-testid="close-filters-button"
      >
        <ClearIcon />
      </IconButton>

      {children}
    </Paper>
  );
}

export default FilterPanel;
