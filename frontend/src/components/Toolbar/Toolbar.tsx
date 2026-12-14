// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import AppsOutlinedIcon from '@mui/icons-material/AppsOutlined';
import HelpIcon from '@mui/icons-material/Help';
import HelpOutlineOutlinedIcon from '@mui/icons-material/HelpOutlineOutlined';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import { Box, IconButton, Tooltip } from '@mui/material';
import { MouseEvent, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import euLdtToolboxImage from '../../assets/images/eu-ldt-toolbox.svg';
import { useActiveSession } from '../../context/ActiveSessionContext';
import { useApiService } from '../../context/ApiServiceContext';
import { useMunicipalContext } from '../../context/MunicipalContext';
import { useAppConfigContext } from '../../context/AppConfigContext';
import useApiCall from '../../hooks/useApiCall';
import { FetchApiService } from '../../services/api';
import AccountMenu from '../AccountMenu/AccountMenu';
import UserLanguageMenu from '../Language/UserLanguageMenu';
import PVButton from '../PVButton/PVButton';
import ToolsMenu, { ToolGroup } from './ToolsMenu';

export interface ToolsApiResponse {
  groups: ToolGroup[];
}

const ICON_COLOR = '#6F797A';

function Toolbar() {
  const { t } = useTranslation();
  const [accountAnchorEl, setAccountAnchorEl] = useState<null | HTMLElement>(null);
  const [toolsAnchorEl, setToolsAnchorEl] = useState<null | HTMLElement>(null);
  const [isHelpActive, setIsHelpActive] = useState(false);
  const helpWindowRef = useRef<Window | null>(null);

  const { config } = useAppConfigContext();
  const { user } = useActiveSession();
  const { municipalities, selected, select } = useMunicipalContext();
  const isUserLoggedIn = !!user;
  const apiService = useApiService();
  const { data: toolsData, makeCall } = useApiCall<ToolsApiResponse | boolean>(
    apiService as FetchApiService,
  );

  useEffect(() => {
    if (user) {
      makeCall('getTools', 'GET');
    }
  }, [makeCall, user]);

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

  const isValidHelperUrl = config?.helperUrl?.trim() && !config?.helperUrl?.includes('_%');

  const handleHelp = () => {
    if (isValidHelperUrl && config?.helperUrl) {
      helpWindowRef.current = window.open(config.helperUrl, '_blank');
      setIsHelpActive(true);

      const checkWindow = setInterval(() => {
        if (helpWindowRef.current?.closed) {
          setIsHelpActive(false);
          clearInterval(checkWindow);
          helpWindowRef.current = null;
        }
      }, 500);
    }
  };

  const hasToolsData = user && toolsData && typeof toolsData !== 'boolean';
  const groups = hasToolsData ? toolsData.groups : [];
  const hasTools = groups.some((g) => g.applications.length > 0);

  return (
    <Box
      data-testid="toolbar"
      sx={{
        backgroundColor: '#fcfcfc',
        minHeight: '56px',
        maxHeight: '56px',
        padding: '8px 16px',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <Box
        component="img"
        src={euLdtToolboxImage}
        alt="EU LDT Toolbox"
        data-testid="eu-ldt-toolbox"
        sx={{
          height: '28px',
          width: 'auto',
        }}
      />

      {municipalities.length > 0 && (
        <Box component="label" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {t('municipalContext.label', 'Municipality')}
          <Box
            component="select"
            data-testid="municipality-context-select"
            value={selected ?? ''}
            onChange={(event) => select((event.target as HTMLSelectElement).value)}
            sx={{ maxWidth: { xs: '120px', sm: '240px' }, padding: '4px' }}
          >
            <option value="">{t('municipalContext.all', 'All my municipalities')}</option>
            {municipalities.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </Box>
        </Box>
      )}
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          gap: '16px',
        }}
      >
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

        <Box
          sx={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          {hasTools && (
            <>
              <Tooltip title={t('toolbar.buttons.settings')}>
                <IconButton data-testid="settings-button" sx={{ display: 'none' }}>
                  <SettingsOutlinedIcon sx={{ color: ICON_COLOR }} />
                </IconButton>
              </Tooltip>
              <Tooltip title={t('toolbar.buttons.notifications')}>
                <IconButton data-testid="notifications-button" sx={{ display: 'none' }}>
                  <NotificationsActiveOutlinedIcon sx={{ color: ICON_COLOR }} />
                </IconButton>
              </Tooltip>
            </>
          )}
          {isValidHelperUrl && (
            <Tooltip title={t('toolbar.buttons.help')}>
              <IconButton onClick={handleHelp} data-testid="help-button">
                {isHelpActive ? (
                  <HelpIcon sx={{ color: ICON_COLOR }} />
                ) : (
                  <HelpOutlineOutlinedIcon sx={{ color: ICON_COLOR }} />
                )}
              </IconButton>
            </Tooltip>
          )}
          {!isUserLoggedIn && <UserLanguageMenu />}
          <Tooltip title={t('toolbar.buttons.account')}>
            <IconButton onClick={handleAccountMenuOpen} data-testid="account-button">
              <AccountCircleOutlinedIcon sx={{ color: ICON_COLOR }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      <AccountMenu anchorEl={accountAnchorEl} handleClose={handleAccountMenuClose} />

      {hasToolsData && (
        <ToolsMenu
          anchorEl={toolsAnchorEl}
          handleClose={handleToolsMenuClose}
          toolsData={toolsData}
        />
      )}
    </Box>
  );
}

export default Toolbar;
