import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import './AccountMenu.scss';
import LogoutDialog from '../LogoutDialog/LogoutDialog';
import { ListItemIcon, ListItemText, Menu, MenuItem } from '@mui/material';

interface Props {
  anchorEl: null | HTMLElement;
  handleClose: () => void;
}

const AccountMenu = function accountMenu({ anchorEl, handleClose }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  const handleOpenLogoutDialog = () => {
    handleClose();
    setOpen(true);
  };

  const handleAccountSettings = () => {};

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
      >
        <MenuItem onClick={handleAccountSettings}>
          <ListItemIcon>
            <SettingsOutlinedIcon />
          </ListItemIcon>
          <ListItemText>{t('toolbar.menus.account.settings')}</ListItemText>
        </MenuItem>
        <MenuItem onClick={handleOpenLogoutDialog}>
          <ListItemIcon>
            <LogoutOutlinedIcon />
          </ListItemIcon>
          <ListItemText>{t('toolbar.menus.account.logout')}</ListItemText>
        </MenuItem>
      </Menu>

      <LogoutDialog open={open} handleClose={handleCloseLogoutDialog} />
    </>
  );
};

export default AccountMenu;
