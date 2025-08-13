import { useContext } from 'react';
import { logout, redirectToLogin } from '../../services/auth.service';
import PVDialog from '../PVDialog/PVDialog';
import { ApiServiceContext } from '../../context/ApiServiceContext';
import { useAppConfigContext } from '../../context/AppConfigContext';

interface Props {
  readonly open: boolean;
  readonly handleClose: () => void;
}

const LogoutDialog = function LogoutDialog({ open, handleClose }: Props) {
  const apiService = useContext(ApiServiceContext);
  const { config } = useAppConfigContext();

  const handleLogout = async () => {
    if (apiService && config) {
      await logout(apiService);
      redirectToLogin(config.apiBaseUrl);
    }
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
          onClick: () => {
            handleLogout();
          },
          variant: 'contained',
        },
      ]}
    />
  );
};

export default LogoutDialog;
