import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloseIcon from '@mui/icons-material/Close';
import ErrorIcon from '@mui/icons-material/Error';
import InfoIcon from '@mui/icons-material/Info';
import WarningIcon from '@mui/icons-material/Warning';
import IconButton from '@mui/material/IconButton';
import Snackbar, { SnackbarCloseReason } from '@mui/material/Snackbar';
import { useState } from 'react';
import './PVSnackbar.scss';

interface PVSnackbarProps {
  severity: 'success' | 'error' | 'warning';
  message: string;
}

function PVSnackbar({ severity, message }: PVSnackbarProps) {
  const [open, setOpen] = useState(true);

  const handleClose = (event: React.SyntheticEvent | Event, reason?: SnackbarCloseReason) => {
    if (reason === 'clickaway') return;
    setOpen(false);
  };

  const icons = {
    success: <CheckCircleIcon fontSize="small" />,
    error: <ErrorIcon fontSize="small" />,
    warning: <WarningIcon fontSize="small" />,
    info: <InfoIcon fontSize="small" />,
  };

  const action = (
    <IconButton size="small" aria-label="close" color="inherit" onClick={handleClose}>
      <CloseIcon fontSize="small" />
    </IconButton>
  );

  return (
    <Snackbar
      className={`pv-snackbar pv-snackbar--${severity}`}
      open={open}
      autoHideDuration={1000}
      onClose={handleClose}
      message={
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {icons[severity]}
          {message}
        </span>
      }
      action={action}
      anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
    />
  );
}

export default PVSnackbar;
