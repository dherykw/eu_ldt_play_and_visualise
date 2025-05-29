import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import AppsOutlinedIcon from '@mui/icons-material/AppsOutlined';
import HelpOutlineOutlinedIcon from '@mui/icons-material/HelpOutlineOutlined';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import { IconButton, Tooltip } from '@mui/material';
import Button from '@mui/material/Button';
import { MouseEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import euLdtToolboxImage from '../../assets/images/eu-ldt-toolbox.svg';
import AccountMenu from '../AccountMenu/AccountMenu';
import './Toolbar.scss';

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
    <div className="toolbar" data-testid="toolbar">
      <img src={euLdtToolboxImage} alt="EU LDT Toolbox" data-testid="eu-ldt-toolbox" />

      <div className="actions">
        <Button
          variant="outlined"
          startIcon={<AppsOutlinedIcon />}
          onClick={handleTools}
          data-testid="tools-button"
        >
          {t('toolbar.buttons.tools')}
        </Button>

        <div className="icons-container">
          <Tooltip title={t('toolbar.buttons.settings')}>
            <IconButton
              onClick={handleSettings}
              aria-label={t('toolbar.buttons.settings')}
              data-testid="settings-button"
            >
              <SettingsOutlinedIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title={t('toolbar.buttons.help')}>
            <IconButton
              onClick={handleHelp}
              aria-label={t('toolbar.buttons.help')}
              data-testid="help-button"
            >
              <HelpOutlineOutlinedIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title={t('toolbar.buttons.notifications')}>
            <IconButton
              onClick={handleNotifications}
              aria-label={t('toolbar.buttons.notifications')}
              data-testid="notifications-button"
            >
              <NotificationsActiveOutlinedIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title={t('toolbar.buttons.account')}>
            <IconButton
              onClick={handleMenu}
              aria-label={t('toolbar.buttons.account')}
              data-testid="account-button"
            >
              <AccountCircleOutlinedIcon />
            </IconButton>
          </Tooltip>
        </div>
      </div>

      <AccountMenu anchorEl={anchorEl} handleClose={handleClose} />
    </div>
  );
};

export default Toolbar;
