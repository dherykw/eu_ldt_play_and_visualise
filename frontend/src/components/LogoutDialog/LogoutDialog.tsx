import { logout, redirectToLogin } from '../../services/auth.service';
import PVDialog from '../PVDialog/PVDialog';

interface Props {
  open: boolean;
  handleClose: () => void;
}

const LogoutDialog = function LogoutDialog({ open, handleClose }: Props) {
  const handleLogout = async () => {
    await logout();
    redirectToLogin();
  };

  return (
    <PVDialog
      open={open}
      title="Log out"
      content="Are you sure you want to log out?"
      width="400px"
      height="184px"
      buttons={[
        {
          text: 'Cancel',
          onClick: handleClose,
          variant: 'outlined',
          autoFocus: true,
        },
        {
          text: 'Yes, Log out',
          onClick: handleLogout,
          variant: 'contained',
        },
      ]}
    />
  );
};

export default LogoutDialog;
