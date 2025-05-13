import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';
import Button from '@mui/material/Button';
import { useTranslation } from 'react-i18next';
import { getLoginUrl, logout } from '../../services/auth.service';

import '../../assets/styles/_dialog.scss';

interface Props {
  open: boolean;
  handleClose: () => void;
}

const LogoutDialog = function logoutDialog({ open, handleClose }: Props) {
  const { t } = useTranslation();

  const handleLogout = async () => {
    await logout();
    const redirectToLogin = await getLoginUrl();
    window.location.href = redirectToLogin;
  };

  return (
    <Dialog open={open} onClose={handleClose} aria-labelledby="responsive-dialog-title">
      <DialogTitle id="responsive-dialog-title">{t('dialog.logout.title')}</DialogTitle>
      <DialogContent>
        <DialogContentText>{t('dialog.logout.body')}</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button autoFocus onClick={handleClose} variant="outlined">
          {t('buttons.cancel')}
        </Button>
        <Button onClick={handleLogout} autoFocus>
          {t('dialog.logout.buttons.confirm')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default LogoutDialog;
