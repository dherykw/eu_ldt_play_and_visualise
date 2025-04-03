import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';
import Button from '@mui/material/Button';
import { logout } from '../../../../services/auth.service';

import '../../../../assets/styles/_dialog.scss';

interface Props {
  open: boolean;
  handleClose: () => void;
}

const LogoutDialog = function logoutDialog({ open, handleClose }: Props) {
  const handleLogout = async () => {
    logout().finally(() => {
      handleClose();
    });
  };

  return (
    <Dialog open={open} onClose={handleClose} aria-labelledby="responsive-dialog-title">
      <DialogTitle id="responsive-dialog-title">Log out</DialogTitle>
      <DialogContent>
        <DialogContentText>Are you sure want to log out?</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button autoFocus onClick={handleClose} variant="outlined">
          Cancel
        </Button>
        <Button onClick={handleLogout} autoFocus>
          Yes, Log out
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default LogoutDialog;
