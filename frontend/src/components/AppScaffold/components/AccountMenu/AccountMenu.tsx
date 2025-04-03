import { useState } from 'react';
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
          <ListItemText>Settings</ListItemText>
        </MenuItem>
        <MenuItem onClick={handleOpenLogoutDialog}>
          <ListItemIcon>
            <LogoutOutlinedIcon />
          </ListItemIcon>
          <ListItemText>Logout</ListItemText>
        </MenuItem>
      </Menu>

      <LogoutDialog open={open} handleClose={handleCloseLogoutDialog} />
    </>
  );
};

export default AccountMenu;
