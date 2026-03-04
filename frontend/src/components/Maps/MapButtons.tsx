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
import {
  Box,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import FirstPersonIcon from '../../assets/icons/FirstPersonIcon';
import TwoDViewIcon from '../../assets/icons/TwoDViewIcon';
import { MAP_MODES } from '../../config/config.const';
import PVButton from '../PVButton/PVButton';
import { MapTrackingState } from './maps.interfaces';
import MapTracking from './MapTracking';

interface MapButtonsProps {
  readonly handleSetMapMode: (mode: string) => void;
  readonly currentMapMode: string;
  readonly hasLayers: boolean;
  readonly enable3D: boolean;
  readonly enableFirstPersonView?: boolean;
  readonly mapId?: string;
  readonly onTrackingChange: (state: MapTrackingState) => void;
  readonly onSummaryClick?: () => void;
  readonly isTablet: boolean;
}

interface Config {
  mode: string;
  icon: React.ElementType;
  key: string;
}

function RenderButtonsOrMenu(props: {
  readonly config: Config[];
  readonly isExpanded: boolean;
  readonly anchorEl: HTMLElement | null;
  readonly setAnchorEl: (el: HTMLElement | null) => void;
  readonly currentMapMode: string;
  readonly enabledModes: Set<string>;
  readonly hasLayers: boolean;
  readonly enable3D: boolean;
  readonly mapId?: string;
  readonly t: (k: string) => string;
  readonly TRANSLATION_PREFIX: string;
  readonly handleSetMapMode: (mode: string) => void;
  readonly onSummaryClick?: () => void;
  readonly isDisabledByCompare?: boolean;
}) {
  const {
    config,
    isExpanded,
    anchorEl,
    setAnchorEl,
    currentMapMode,
    enabledModes,
    hasLayers,
    enable3D,
    mapId,
    t,
    TRANSLATION_PREFIX,
    handleSetMapMode,
    onSummaryClick,
    isDisabledByCompare = false,
  } = props;

  const openMenu = Boolean(anchorEl);

  useEffect(() => {
    if (anchorEl) {
      setAnchorEl(null);
    }
  }, [isExpanded]);

  const handleModeChange = (mode: string) => {
    if (mode === MAP_MODES.SUMMARY && onSummaryClick) {
      onSummaryClick();
    } else {
      handleSetMapMode(mode);
    }
  };

  const handleOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => setAnchorEl(null);

  const handleSelect = (mode: string) => {
    handleModeChange(mode);
    setAnchorEl(null);
  };

  const getButtonState = (button: Config) => {
    const isCurrent = currentMapMode === button.mode;
    const compareDisabled = button.mode === MAP_MODES.COMPARE && !hasLayers;
    const summaryDisabled = button.mode === MAP_MODES.SUMMARY && (!hasLayers || !onSummaryClick);
    const threeDDisabled = button.mode === MAP_MODES.THREE_D_VIEW && !enable3D;
    const reportDisabled = button.mode === MAP_MODES.REPORT && !mapId;
    const modeDisabled = !enabledModes.has(button.mode);
    const disabledByCompareMode = isDisabledByCompare && button.mode !== MAP_MODES.COMPARE;
    const isDisabled =
      isCurrent ||
      modeDisabled ||
      compareDisabled ||
      threeDDisabled ||
      reportDisabled ||
      summaryDisabled ||
      disabledByCompareMode;

    return { isCurrent, isDisabled };
  };

  const getCurrentButton = config.find((b) => b.mode === currentMapMode) ?? config[0];

  const theme = useTheme();

  const menuItemStyles = {
    color: theme.palette.primary.main,
    '&.MuiButtonBase-root.MuiMenuItem-root .MuiTypography-root': {
      ...theme.typography.buttonBold,
    },
    '& .MuiListItemIcon-root .MuiSvgIcon-root': {
      // eslint-disable-next-line prefer-template
      fill: theme.palette.primary.main + ' !important',
    },
    '&.Mui-selected': {
      backgroundColor: '#0044941F',
      color: theme.palette.primary.main,
      opacity: 1,
      '& .MuiListItemIcon-root .MuiSvgIcon-root': {
        // eslint-disable-next-line prefer-template
        fill: theme.palette.primary.main + ' !important',
      },
    },
  };

  if (isExpanded) {
    return (
      <>
        {config.map((button, index) => {
          const { isCurrent, isDisabled } = getButtonState(button);
          const isLast = index === config.length - 1;
          return (
            <Box key={button.mode} sx={isLast ? { marginRight: '12px' } : undefined}>
              <PVButton
                variants={{ type: 'primary', scope: 'map' }}
                modifiers={{ selected: isCurrent, disabled: isDisabled }}
                onClick={() => handleModeChange(button.mode)}
              >
                <button.icon />
                {t(`${TRANSLATION_PREFIX}.${button.key}`)}
              </PVButton>
            </Box>
          );
        })}
      </>
    );
  }

  return (
    <Box sx={{ marginRight: '12px', '& button': { whiteSpace: 'nowrap' } }}>
      <PVButton
        variants={{ type: 'primary', scope: 'map' }}
        onClick={handleOpen}
        modifiers={{
          selected: config.some((b) => b.mode === currentMapMode),
          disabled: isDisabledByCompare,
        }}
      >
        {React.createElement(getCurrentButton.icon)}
        {t(`${TRANSLATION_PREFIX}.${getCurrentButton.key}`)}
        <ExpandMoreIcon />
      </PVButton>

      <Menu
        anchorEl={anchorEl}
        open={openMenu}
        onClose={handleClose}
        transformOrigin={{ horizontal: 'left', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'left', vertical: 'bottom' }}
      >
        {config.map((button) => {
          const { isCurrent, isDisabled } = getButtonState(button);
          return (
            <MenuItem
              key={button.mode}
              onClick={() => handleSelect(button.mode)}
              disabled={isDisabled}
              selected={isCurrent}
              sx={menuItemStyles}
            >
              <ListItemIcon sx={{ color: 'inherit' }}>
                <button.icon />
              </ListItemIcon>
              <ListItemText primary={t(`${TRANSLATION_PREFIX}.${button.key}`)} />
            </MenuItem>
          );
        })}
      </Menu>
    </Box>
  );
}

function Separator() {
  return (
    <Box
      sx={{
        width: '3px',
        height: '24px',
        backgroundColor: '#C4C9CF',
        mx: '0px',
        borderRadius: '8px',
        flexShrink: 0,
      }}
    />
  );
}

export default function MapButtons({
  handleSetMapMode,
  currentMapMode,
  hasLayers,
  enable3D,
  enableFirstPersonView = true,
  mapId,
  onTrackingChange,
  onSummaryClick,
  isTablet,
}: MapButtonsProps) {
  const { t } = useTranslation();

  const isLg = useMediaQuery('(min-width:1330px)');

  const [anchorMain, setAnchorMain] = React.useState<HTMLElement | null>(null);
  const [anchorView, setAnchorView] = React.useState<HTMLElement | null>(null);

  const TRANSLATION_PREFIX = 'domains.maps.buttons';

  const enabledModes = new Set([
    MAP_MODES.TWO_D_VIEW,
    MAP_MODES.COMPARE,
    MAP_MODES.THREE_D_VIEW,
    ...(mapId ? [MAP_MODES.REPORT] : []),
    MAP_MODES.SUMMARY,
    ...(enableFirstPersonView ? [MAP_MODES.FIRST_PERSON_VIEW] : []),
  ]);

  const mainButtonsConfig: Config[] = [
    { mode: MAP_MODES.SUMMARY, icon: InfoOutlineIcon, key: 'summary' },
    { mode: MAP_MODES.REPORT, icon: AssignmentOutlinedIcon, key: 'reports' },
  ];

  const viewButtonsConfig: Config[] = [
    { mode: MAP_MODES.TWO_D_VIEW, icon: TwoDViewIcon, key: '2Dview' },
    { mode: MAP_MODES.THREE_D_VIEW, icon: ThreeDRotationIcon, key: '3Dview' },
    { mode: MAP_MODES.FIRST_PERSON_VIEW, icon: FirstPersonIcon, key: '1stPersonView' },
  ];

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 1,
        ml: '8px',
      }}
      data-testid="map-actions-buttons"
    >
      {!isTablet && (
        <>
          <RenderButtonsOrMenu
            config={mainButtonsConfig}
            isExpanded={isLg}
            anchorEl={anchorMain}
            setAnchorEl={setAnchorMain}
            currentMapMode={currentMapMode}
            enabledModes={enabledModes}
            hasLayers={hasLayers}
            enable3D={enable3D}
            mapId={mapId}
            t={t}
            TRANSLATION_PREFIX={TRANSLATION_PREFIX}
            handleSetMapMode={handleSetMapMode}
            onSummaryClick={onSummaryClick}
            isDisabledByCompare={currentMapMode === MAP_MODES.COMPARE}
          />

          <Separator />
        </>
      )}

      <MapTracking
        onTrackingChange={onTrackingChange}
        disabled={currentMapMode === MAP_MODES.COMPARE}
      />

      <PVButton
        variants={{ type: 'primary', scope: 'map' }}
        modifiers={{
          selected: currentMapMode === MAP_MODES.COMPARE,
          disabled: !hasLayers,
        }}
        onClick={() => {
          if (currentMapMode === MAP_MODES.COMPARE) {
            handleSetMapMode(MAP_MODES.TWO_D_VIEW);
          } else {
            handleSetMapMode(MAP_MODES.COMPARE);
          }
        }}
      >
        <CompareIcon />
        {t(
          `${TRANSLATION_PREFIX}.${currentMapMode === MAP_MODES.COMPARE ? 'exitCompare' : 'compare'}`,
        )}
      </PVButton>

      <RenderButtonsOrMenu
        config={viewButtonsConfig}
        isExpanded={false}
        anchorEl={anchorView}
        setAnchorEl={setAnchorView}
        currentMapMode={currentMapMode}
        enabledModes={enabledModes}
        hasLayers={hasLayers}
        enable3D={enable3D}
        mapId={mapId}
        t={t}
        TRANSLATION_PREFIX={TRANSLATION_PREFIX}
        handleSetMapMode={handleSetMapMode}
        isDisabledByCompare={currentMapMode === MAP_MODES.COMPARE}
      />
    </Box>
  );
}
