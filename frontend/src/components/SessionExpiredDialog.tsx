// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { useTranslation } from 'react-i18next';
import { useAppConfigContext } from '../context/AppConfigContext';
import { redirectToLogin } from '../services/auth.service';
import PVDialog from './PVDialog/PVDialog';

interface SessionExpiredDialogProps {
  readonly open: boolean;
}

function SessionExpiredDialog({ open }: SessionExpiredDialogProps) {
  const { config } = useAppConfigContext();
  const { t } = useTranslation();

  const handleLoginRedirect = () => {
    if (config) {
      redirectToLogin(config.apiBaseUrl);
    }
  };

  return (
    <PVDialog
      open={open}
      title="Your session expired"
      variants={{ scope: 'sessionExpired' }}
      onClose={handleLoginRedirect}
      // prettier-ignore
      content={(
        <>
          {t('dialog.sessionExpired.title')}
          <br />
          {t('dialog.sessionExpired.body')}
        </>
      )}
      buttons={[
        {
          text: 'Login again',
          onClick: handleLoginRedirect,
          variants: { type: 'primary', scope: 'dialog' },
          autoFocus: true,
        },
      ]}
    />
  );
}

export default SessionExpiredDialog;
