import './Toolbar.scss';
import { MouseEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@mui/material';
import Button from '@mui/material/Button';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import HelpOutlineOutlinedIcon from '@mui/icons-material/HelpOutlineOutlined';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import AppsOutlinedIcon from '@mui/icons-material/AppsOutlined';
import euLdtToolboxImage from '../../../../assets/images/eu-ldt-toolbox.svg';
import AccountMenu from '../AccountMenu/AccountMenu';

const Toolbar = function toolbar() {
  const { t } = useTranslation();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const handleTools = () => {};

  const handleSettings = () => {};

  const handleHelp = () => {};

  const handleNotifications = () => {};

  const handleMenu = (event: MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  return (
    <div className="toolbar">
      <img src={euLdtToolboxImage} alt="EU LDT Toolbox" />

      <div className="actions">
        <Button variant="outlined" startIcon={<AppsOutlinedIcon />} onClick={handleTools}>
          {t('toolbar.buttons.tools')}
        </Button>

        <div className="icons-container">
          <IconButton onClick={handleSettings}>
            <SettingsOutlinedIcon />
          </IconButton>
          <IconButton onClick={handleHelp}>
            <HelpOutlineOutlinedIcon />
          </IconButton>
          <IconButton onClick={handleNotifications}>
            <NotificationsActiveOutlinedIcon />
          </IconButton>
          <IconButton onClick={handleMenu}>
            <AccountCircleOutlinedIcon />
          </IconButton>
        </div>
      </div>

      <AccountMenu anchorEl={anchorEl} handleClose={handleClose} />
    </div>
  );
};

export default Toolbar;
