import { useContext } from 'react';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation();

  const handleLogout = async () => {
    if (apiService && config) {
      await logout(apiService);
      redirectToLogin(config.apiBaseUrl);
    }
  };

  return (
    <PVDialog
      open={open}
      title={t('dialog.logout.title')}
      content={t('dialog.logout.body')}
      width="400px"
      height="184px"
      buttons={[
        {
          text: t('dialog.logout.buttons.cancel'),
          onClick: handleClose,
          variants: { type: 'secondary', scope: 'dialog' },
        },
        {
          text: t('dialog.logout.buttons.confirm'),
          onClick: () => {
            handleLogout();
          },
          variants: { type: 'primary', scope: 'dialog' },
        },
      ]}
    />
  );
};

export default LogoutDialog;
