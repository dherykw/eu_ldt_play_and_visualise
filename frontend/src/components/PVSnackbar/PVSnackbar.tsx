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
import { useState } from 'react';
import './PVSnackbar.scss';

export interface PVSnackbarProps {
  readonly severity: 'success' | 'error' | 'warning' | 'info';
  readonly message: string;
}

function SnackbarMessage({ severity, message }: PVSnackbarProps) {
  const icons = {
    success: <CheckCircleIcon />,
    error: <ErrorIcon />,
    warning: <WarningIcon />,
    info: <InfoIcon />,
  };

  return (
    <div className="snackbar-message">
      {icons[severity]}
      <span>{message}</span>
    </div>
  );
}

function PVSnackbar({ severity, message }: PVSnackbarProps) {
  const [open, setOpen] = useState(true);

  const handleClose = (_event: React.SyntheticEvent | Event, reason?: SnackbarCloseReason) => {
    if (reason === 'clickaway') return;
    setOpen(false);
  };

  const action = (
    <IconButton size="small" aria-label="close" color="inherit" onClick={handleClose}>
      <CloseIcon fontSize="small" />
    </IconButton>
  );

  return (
    <Snackbar
      className={`pv-snackbar--${severity}`}
      open={open}
      autoHideDuration={6000}
      onClose={handleClose}
      message={<SnackbarMessage severity={severity} message={message} />}
      action={action}
      anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      data-testid={`pv-snackbar-${severity}`}
    />
  );
}

export default PVSnackbar;
