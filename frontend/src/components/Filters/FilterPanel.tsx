// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { IconButton, Paper } from '@mui/material';
import ClearIcon from '@mui/icons-material/Clear';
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
        top: '80px',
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
        boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.1)',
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
