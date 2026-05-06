// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useActiveSession } from '../../context/ActiveSessionContext';
import { ApiServiceContext } from '../../context/ApiServiceContext';
import { logout } from '../../services/auth.service';
import PVDialog from '../PVDialog/PVDialog';

interface Props {
  readonly open: boolean;
  readonly handleClose: () => void;
}

const LogoutDialog = function LogoutDialog({ open, handleClose }: Props) {
  const apiService = useContext(ApiServiceContext);
  const { setUser } = useActiveSession();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleLogout = async () => {
    if (apiService) {
      handleClose();
      await logout(apiService);
      setUser(null);
      navigate('/');
    }
  };

  return (
    <PVDialog
      open={open}
      title={t('dialog.logout.title')}
      content={t('dialog.logout.body')}
      variants={{ scope: 'logout' }}
      onClose={handleClose}
      buttons={[
        {
          text: t('dialog.logout.buttons.cancel'),
          onClick: handleClose,
          variants: { type: 'secondary', scope: 'dialog' },
        },
        {
          text: t('dialog.logout.buttons.confirm'),
          onClick: () => {
            void handleLogout();
          },
          variants: { type: 'primary', scope: 'dialog' },
        },
      ]}
    />
  );
};

export default LogoutDialog;
