import { redirectToLogin } from '../services/auth.service';
import PVDialog from './PVDialog/PVDialog';

import { useAppConfigContext } from '../context/AppConfigContext';

interface SessionExpiredDialogProps {
  readonly open: boolean;
}

function SessionExpiredDialog({ open }: SessionExpiredDialogProps) {
  const { config } = useAppConfigContext();

  const handleLoginRedirect = () => {
    if (config) {
      redirectToLogin(config.apiBaseUrl);
    }
  };

  return (
    <PVDialog
      open={open}
      title="Your session expired"
      // prettier-ignore
      content={(
        <>
          Your session has expired due to inactivity.
          <br />
          Please login again to continue using the app.
        </>
      )}
      width="400px"
      height="204px"
      buttons={[
        {
          text: 'Login again',
          onClick: handleLoginRedirect,
          variant: 'contained',
          autoFocus: true,
        },
      ]}
    />
  );
}

export default SessionExpiredDialog;
