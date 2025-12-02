// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import AppsOutlinedIcon from '@mui/icons-material/AppsOutlined';
import HelpOutlineOutlinedIcon from '@mui/icons-material/HelpOutlineOutlined';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import { IconButton, Tooltip } from '@mui/material';
import { MouseEvent, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import euLdtToolboxImage from '../../assets/images/eu-ldt-toolbox.svg';
import { useApiService } from '../../context/ApiServiceContext';
import useApiCall from '../../hooks/useApiCall';
import { FetchApiService } from '../../services/api';
import AccountMenu from '../AccountMenu/AccountMenu';
import PVButton from '../PVButton/PVButton';
import './Toolbar.scss';
import ToolsMenu, { ToolGroup } from './ToolsMenu';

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
  const groups = hasToolsData ? toolsData.groups : [];
  const hasTools = groups.some((g) => g.applications.length > 0);

  return (
    <div className="toolbar" data-testid="toolbar">
      <img src={euLdtToolboxImage} alt="EU LDT Toolbox" data-testid="eu-ldt-toolbox" />

      <div className="actions">
        {hasTools && (
          <PVButton
            onClick={handleToolsMenuOpen}
            variants={{ type: 'primary', scope: 'tools' }}
            data-testid="tools-button"
          >
            <AppsOutlinedIcon fontSize="small" />
            {t('toolbar.buttons.tools')}
          </PVButton>
        )}

        <div className="icons-container">
          {hasTools && (
            <>
              <Tooltip title={t('toolbar.buttons.settings')}>
                <IconButton onClick={handleSettings} data-testid="settings-button">
                  <SettingsOutlinedIcon sx={{ color: '#6F797A' }} />
                </IconButton>
              </Tooltip>
              <Tooltip title={t('toolbar.buttons.help')}>
                <IconButton onClick={handleHelp} data-testid="help-button">
                  <HelpOutlineOutlinedIcon sx={{ color: '#6F797A' }} />
                </IconButton>
              </Tooltip>
              <Tooltip title={t('toolbar.buttons.notifications')}>
                <IconButton onClick={handleNotifications} data-testid="notifications-button">
                  <NotificationsActiveOutlinedIcon sx={{ color: '#6F797A' }} />
                </IconButton>
              </Tooltip>
            </>
          )}
          <Tooltip title={t('toolbar.buttons.account')}>
            <IconButton onClick={handleAccountMenuOpen} data-testid="account-button">
              <AccountCircleOutlinedIcon sx={{ color: '#6F797A' }} />
            </IconButton>
          </Tooltip>
        </div>
      </div>

      <AccountMenu anchorEl={accountAnchorEl} handleClose={handleAccountMenuClose} />

      {hasToolsData && (
        <ToolsMenu
          anchorEl={toolsAnchorEl}
          handleClose={handleToolsMenuClose}
          toolsData={toolsData}
        />
      )}
    </div>
  );
}

export default Toolbar;
