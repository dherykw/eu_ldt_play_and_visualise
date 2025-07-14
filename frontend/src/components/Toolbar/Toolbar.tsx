import { useState, MouseEvent, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { IconButton, Tooltip, Button } from '@mui/material';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import AppsOutlinedIcon from '@mui/icons-material/AppsOutlined';
import HelpOutlineOutlinedIcon from '@mui/icons-material/HelpOutlineOutlined';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import euLdtToolboxImage from '../../assets/images/eu-ldt-toolbox.svg';
import { FetchApiService } from '../../services/api';
import useApiCall from '../../hooks/useApiCall';
import AccountMenu from '../AccountMenu/AccountMenu';
import { useApiService } from '../../context/ApiServiceContext';
import ToolsMenu, { ToolGroup } from './ToolsMenu';
import './Toolbar.scss';

export interface ToolsApiResponse {
  groups: ToolGroup[];
}

function Toolbar() {
  const { t } = useTranslation();
  const [accountAnchorEl, setAccountAnchorEl] = useState<null | HTMLElement>(null);
  const [toolsAnchorEl, setToolsAnchorEl] = useState<null | HTMLElement>(null);

  const apiService = useApiService();
  const { data: toolsData, makeCall } = useApiCall<ToolsApiResponse | boolean>(
    apiService as FetchApiService,
  );

  useEffect(() => {
    makeCall('getTools', 'GET');
  }, [makeCall]);

  const handleToolsMenuOpen = (event: MouseEvent<HTMLElement>) => {
    setToolsAnchorEl(event.currentTarget);
  };

  const handleToolsMenuClose = () => {
    setToolsAnchorEl(null);
  };

  const handleAccountMenuOpen = (event: MouseEvent<HTMLElement>) => {
    setAccountAnchorEl(event.currentTarget);
  };

  const handleAccountMenuClose = () => {
    setAccountAnchorEl(null);
  };

  const handleSettings = () => {};
  const handleHelp = () => {};
  const handleNotifications = () => {};

  const hasToolsData = toolsData && typeof toolsData !== 'boolean';
  const groups = hasToolsData ? (toolsData as ToolsApiResponse).groups : [];
  const hasTools = groups.some((g) => g.applications.length > 0);

  return (
    <div className="toolbar" data-testid="toolbar">
      <img src={euLdtToolboxImage} alt="EU LDT Toolbox" data-testid="eu-ldt-toolbox" />

      <div className="actions">
        {hasTools && (
          <Button
            variant="outlined"
            startIcon={<AppsOutlinedIcon />}
            onClick={handleToolsMenuOpen}
            data-testid="tools-button"
          >
            {t('toolbar.buttons.tools')}
          </Button>
        )}

        <div className="icons-container">
          {hasTools && (
            <>
              <Tooltip title={t('toolbar.buttons.settings')}>
                <IconButton onClick={handleSettings} data-testid="settings-button">
                  <SettingsOutlinedIcon />
                </IconButton>
              </Tooltip>
              <Tooltip title={t('toolbar.buttons.help')}>
                <IconButton onClick={handleHelp} data-testid="help-button">
                  <HelpOutlineOutlinedIcon />
                </IconButton>
              </Tooltip>
              <Tooltip title={t('toolbar.buttons.notifications')}>
                <IconButton onClick={handleNotifications} data-testid="notifications-button">
                  <NotificationsActiveOutlinedIcon />
                </IconButton>
              </Tooltip>
            </>
          )}
          <Tooltip title={t('toolbar.buttons.account')}>
            <IconButton onClick={handleAccountMenuOpen} data-testid="account-button">
              <AccountCircleOutlinedIcon />
            </IconButton>
          </Tooltip>
        </div>
      </div>

      <AccountMenu anchorEl={accountAnchorEl} handleClose={handleAccountMenuClose} />

      {hasToolsData && (
        <ToolsMenu
          anchorEl={toolsAnchorEl}
          handleClose={handleToolsMenuClose}
          toolsData={toolsData as ToolsApiResponse}
        />
      )}
    </div>
  );
}

export default Toolbar;
