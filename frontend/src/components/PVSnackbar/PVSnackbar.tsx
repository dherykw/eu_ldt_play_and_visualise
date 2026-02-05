// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloseIcon from '@mui/icons-material/Close';
import ErrorIcon from '@mui/icons-material/Error';
import InfoIcon from '@mui/icons-material/Info';
import WarningIcon from '@mui/icons-material/Warning';
import IconButton from '@mui/material/IconButton';
import Snackbar, { SnackbarCloseReason } from '@mui/material/Snackbar';
import Box from '@mui/material/Box';
import { useState } from 'react';

export interface PVSnackbarProps {
  readonly severity: 'success' | 'error' | 'warning' | 'info';
  readonly message: string;
}

interface SnackbarMessageProps extends PVSnackbarProps {
  readonly onClose: () => void;
}

function SnackbarMessage({ severity, message, onClose }: SnackbarMessageProps) {
  const icons = {
    success: <CheckCircleIcon />,
    error: <ErrorIcon />,
    warning: <WarningIcon />,
    info: <InfoIcon />,
  };

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        width: '100%',
        gap: 2,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flex: 1 }}>
        {icons[severity]}
        <span>{message}</span>
      </Box>
      <IconButton size="small" aria-label="close" color="inherit" onClick={onClose}>
        <CloseIcon fontSize="small" />
      </IconButton>
    </Box>
  );
}

function PVSnackbar({ severity, message }: PVSnackbarProps) {
  const [open, setOpen] = useState(true);

  const handleClose = (_event: React.SyntheticEvent | Event, reason?: SnackbarCloseReason) => {
    if (reason === 'clickaway') return;
    setOpen(false);
  };

  const handleButtonClose = () => {
    setOpen(false);
  };

  const colors = {
    success: { backgroundColor: '#eaf5ea', color: '#226425' },
    error: { backgroundColor: '#ffd9dd', color: '#930002' },
    warning: { backgroundColor: '#fff9c4', color: '#663c00' },
    info: { backgroundColor: '#e3f2fd', color: '#01579b' },
  };

  return (
    <Snackbar
      open={open}
      autoHideDuration={6000}
      onClose={handleClose}
      message={
        <SnackbarMessage severity={severity} message={message} onClose={handleButtonClose} />
      }
      anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      data-testid={`pv-snackbar-${severity}`}
      slotProps={{
        content: {
          sx: {
            ...colors[severity],
          },
        },
      }}
    />
  );
}

export default PVSnackbar;
