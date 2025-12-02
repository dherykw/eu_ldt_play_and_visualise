// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import CompareIcon from '@mui/icons-material/Compare';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import InfoOutlineIcon from '@mui/icons-material/InfoOutline';
import ThreeDRotationIcon from '@mui/icons-material/ThreeDRotation';
import VideocamOutlined from '@mui/icons-material/VideocamOutlined';
import ViewQuiltOutlinedIcon from '@mui/icons-material/ViewQuiltOutlined';
import {
  Box,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MAP_MODES } from '../../config/config.const';
import PVButton from '../PVButton/PVButton';
import { MapTrackingState } from './maps.interfaces';
import MapTracking from './MapTracking';

interface MapButtonsProps {
  readonly handleSetMapMode: (mode: string) => void;
  readonly currentMapMode: string;
  readonly hasLayers: boolean;
  readonly enable3D: boolean;
  readonly isEditContext: boolean;
  readonly onTrackingChange: (state: MapTrackingState) => void;
}

interface MapButtonConfig {
  mode: string;
  icon: React.ElementType;
  translationKey: string;
}

function MapButtons({
  handleSetMapMode,
  currentMapMode,
  hasLayers,
  enable3D,
  isEditContext,
  onTrackingChange,
}: MapButtonsProps) {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps.buttons';
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);
  const theme = useTheme();
  const isLgScreen = useMediaQuery(theme.breakpoints.up('lg'));

  const enabledModes = new Set([
    MAP_MODES.TWO_D_VIEW,
    MAP_MODES.COMPARE,
    MAP_MODES.THREE_D_VIEW,
    ...(isEditContext ? [MAP_MODES.REPORT] : []),
  ]);

  const mainButtonsConfig: MapButtonConfig[] = [
    { mode: MAP_MODES.REPORT, icon: AssignmentOutlinedIcon, translationKey: 'report' },
    { mode: MAP_MODES.SUMMARY, icon: InfoOutlineIcon, translationKey: 'summary' },
    { mode: MAP_MODES.COMPARE, icon: CompareIcon, translationKey: 'compare' },
  ];

  const viewButtonsConfig: MapButtonConfig[] = [
    { mode: MAP_MODES.TWO_D_VIEW, icon: ViewQuiltOutlinedIcon, translationKey: '2Dview' },
    { mode: MAP_MODES.THREE_D_VIEW, icon: ThreeDRotationIcon, translationKey: '3Dview' },
    { mode: MAP_MODES.FIRST_PERSON_VIEW, icon: VideocamOutlined, translationKey: '1stPersonView' },
  ];

  const handleMenuClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleViewModeSelect = (mode: string) => {
    handleSetMapMode(mode);
    handleMenuClose();
  };

  const getCurrentViewIcon = () => {
    const currentViewButton = viewButtonsConfig.find((b) => b.mode === currentMapMode);
    return currentViewButton ? currentViewButton.icon : ViewQuiltOutlinedIcon;
  };

  const getCurrentViewLabel = () => {
    const currentViewButton = viewButtonsConfig.find((b) => b.mode === currentMapMode);
    return currentViewButton
      ? t(`${TRANSLATION_PREFIX}.${currentViewButton.translationKey}`)
      : t(`${TRANSLATION_PREFIX}.2Dview`);
  };

  const renderModeButton = (button: MapButtonConfig, allowCompareCheck = false) => {
    const isCurrentMode = currentMapMode === button.mode;
    const compareDisabled = allowCompareCheck && button.mode === MAP_MODES.COMPARE && !hasLayers;
    const threeDDisabled = button.mode === MAP_MODES.THREE_D_VIEW && !enable3D;
    const reportDisabled = button.mode === MAP_MODES.REPORT && !isEditContext;
    const isModeDisabled = isCurrentMode || !enabledModes.has(button.mode);
    const isDisabled = isModeDisabled || compareDisabled || threeDDisabled || reportDisabled;

    return (
      <PVButton
        key={button.mode}
        variants={{ type: 'primary', scope: 'map' }}
        modifiers={{ selected: isCurrentMode, disabled: isDisabled }}
        onClick={() => handleSetMapMode(button.mode)}
      >
        <button.icon />
        {t(`${TRANSLATION_PREFIX}.${button.translationKey}`)}
      </PVButton>
    );
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 1,
        marginLeft: '8px',
      }}
      data-testid="map-actions-buttons"
    >
      {mainButtonsConfig.map((button) => renderModeButton(button, true))}

      <Box
        sx={{
          width: '3px',
          height: '24px',
          backgroundColor: '#C4C9CF',
          marginRight: '8px',
          marginLeft: '8px',
        }}
      />

      <MapTracking onTrackingChange={onTrackingChange} />

      <Box
        sx={{
          width: '3px',
          height: '24px',
          backgroundColor: '#C4C9CF',
          marginRight: '8px',
          marginLeft: '8px',
        }}
      />

      {isLgScreen ? (
        viewButtonsConfig.map((button) => renderModeButton(button))
      ) : (
        <>
          <PVButton
            variants={{ type: 'primary', scope: 'map' }}
            onClick={handleMenuClick}
            modifiers={{ selected: viewButtonsConfig.some((b) => b.mode === currentMapMode) }}
          >
            {React.createElement(getCurrentViewIcon())}
            {getCurrentViewLabel()}
            <ExpandMoreIcon />
          </PVButton>

          <Menu
            data-testid="maps-view-mode-menu"
            anchorEl={anchorEl}
            open={open}
            onClose={handleMenuClose}
            slotProps={{
              paper: {
                'aria-labelledby': 'view-mode-button',
              },
            }}
            transformOrigin={{ horizontal: 'left', vertical: 'top' }}
            anchorOrigin={{ horizontal: 'left', vertical: 'bottom' }}
          >
            {viewButtonsConfig.map((button) => {
              const isCurrentMode = currentMapMode === button.mode;
              const threeDDisabled = button.mode === MAP_MODES.THREE_D_VIEW && !enable3D;
              const isDisabled = isCurrentMode || !enabledModes.has(button.mode) || threeDDisabled;

              return (
                <MenuItem
                  key={button.mode}
                  onClick={() => handleViewModeSelect(button.mode)}
                  disabled={isDisabled}
                  selected={isCurrentMode}
                  sx={{
                    '&.Mui-selected': {
                      backgroundColor: '#004494',
                      color: '#ffffffff',
                    },
                  }}
                >
                  <ListItemIcon>
                    <button.icon />
                  </ListItemIcon>
                  <ListItemText primary={t(`${TRANSLATION_PREFIX}.${button.translationKey}`)} />
                </MenuItem>
              );
            })}
          </Menu>
        </>
      )}
    </Box>
  );
}

export default MapButtons;
