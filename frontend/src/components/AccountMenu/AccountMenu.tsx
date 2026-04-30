// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import LoginOutlinedIcon from '@mui/icons-material/LoginOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useActiveSession } from '../../context/ActiveSessionContext';
import { useAppConfigContext } from '../../context/AppConfigContext';
import { redirectToLogin } from '../../services/auth.service';
import LogoutDialog from '../LogoutDialog/LogoutDialog';

interface Props {
  readonly anchorEl: null | HTMLElement;
  readonly handleClose: () => void;
}

function AccountMenu({ anchorEl, handleClose }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { user } = useActiveSession();
  const { config } = useAppConfigContext();

  const handleOpenLogoutDialog = () => {
    handleClose();
    setOpen(true);
  };

  const handleLogin = () => {
    handleClose();
    if (config) {
      redirectToLogin(config.apiBaseUrl);
    }
  };

  const handleCloseLogoutDialog = () => {
    setOpen(false);
  };

  return (
    <>
      <Menu
        id="menu-appbar"
        anchorEl={anchorEl}
        anchorOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        keepMounted
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        open={Boolean(anchorEl)}
        onClose={handleClose}
        slotProps={{
          paper: {
            sx: {
              minWidth: '200px',
            },
          },
        }}
      >
        <MenuItem
          onClick={user ? handleOpenLogoutDialog : handleLogin}
          sx={{
            '&:hover': {
              backgroundColor: '#d8e2ff',
              '& .MuiListItemIcon-root .MuiSvgIcon-root': {
                fill: '#21272a',
              },
              '& .MuiTypography-root': {
                color: '#004494',
                fontWeight: 700,
              },
            },
          }}
        >
          <ListItemIcon
            sx={{
              '& .MuiSvgIcon-root': {
                fill: '#0e1315',
              },
            }}
          >
            {user ? <LogoutOutlinedIcon /> : <LoginOutlinedIcon />}
          </ListItemIcon>
          <ListItemText
            sx={{
              '& .MuiTypography-root': {
                fontFamily: '"Open Sans", sans-serif',
                fontWeight: 400,
                fontSize: '16px',
                lineHeight: '24px',
                letterSpacing: '0.5px',
                verticalAlign: 'middle',
              },
            }}
          >
            {user ? t('toolbar.menus.account.logout') : t('toolbar.menus.account.login')}
          </ListItemText>
        </MenuItem>
      </Menu>

      <LogoutDialog open={open} handleClose={handleCloseLogoutDialog} />
    </>
  );
}

export default AccountMenu;
