import { useTranslation } from 'react-i18next';
import { logout } from '../../services/auth.service';
import PVDialog from '../PVDialog/PVDialog';

interface Props {
  open: boolean;
  handleClose: () => void;
}

const LogoutDialog = function LogoutDialog({ open, handleClose }: Props) {
  const { t } = useTranslation();

  const handleLogout = async () => {
    // @todo: redirects to logout URL when confirm button is clicked
    window.location.href = await logout();
  };

  return (
    <PVDialog
      open={open}
      title={t('dialog.logout.title')}
      content={t('dialog.logout.body')}
      buttons={[
        {
          text: t('buttons.cancel'),
          onClick: handleClose,
          variant: 'outlined',
          autoFocus: true,
        },
        {
          text: t('dialog.logout.buttons.confirm'),
          onClick: handleLogout,
          autoFocus: true,
        },
      ]}
    />
  );
};

export default LogoutDialog;
