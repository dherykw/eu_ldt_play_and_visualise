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
      title={t('dialog.sessionExpired.title')}
      variants={{ scope: 'sessionExpired' }}
      onClose={handleLoginRedirect}
      // prettier-ignore
      content={(
        <>
          {t('dialog.sessionExpired.body')}
          <br />
          {t('dialog.sessionExpired.summary')}
        </>
      )}
      buttons={[
        {
          text: t('dialog.sessionExpired.button'),
          onClick: handleLoginRedirect,
          variants: { type: 'primary', scope: 'dialog' },
          autoFocus: true,
        },
      ]}
    />
  );
}

export default SessionExpiredDialog;
