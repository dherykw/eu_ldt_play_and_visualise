import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import CompareIcon from '@mui/icons-material/Compare';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import InfoOutlineIcon from '@mui/icons-material/InfoOutline';
import ThreeDRotationIcon from '@mui/icons-material/ThreeDRotation';
import VideocamOutlined from '@mui/icons-material/VideocamOutlined';
import ViewQuiltOutlinedIcon from '@mui/icons-material/ViewQuiltOutlined';
import {
  Box,
  Button,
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

interface MapButtonsProps {
  readonly handleSetMapMode: (mode: string) => void;
  readonly currentMapMode: string;
  readonly hasLayers: boolean;
}

interface MapButtonConfig {
  mode: string;
  icon: React.ElementType;
  translationKey: string;
  isSeparator?: boolean;
}

function MapButtons({ handleSetMapMode, currentMapMode, hasLayers }: MapButtonsProps) {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps.buttons';
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);
  const theme = useTheme();
  const isLgScreen = useMediaQuery(theme.breakpoints.up('lg'));

  // Define which modes are enabled
  const enabledModes = [MAP_MODES.TWO_D_VIEW, MAP_MODES.COMPARE];

  const mainButtonsConfig: MapButtonConfig[] = [
    { mode: MAP_MODES.REPORT, icon: AssessmentOutlinedIcon, translationKey: 'report' },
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
    const currentViewButton = viewButtonsConfig.find((button) => button.mode === currentMapMode);
    return currentViewButton ? currentViewButton.icon : ViewQuiltOutlinedIcon;
  };

  const getCurrentViewLabel = () => {
    const currentViewButton = viewButtonsConfig.find((button) => button.mode === currentMapMode);
    return currentViewButton
      ? t(`${TRANSLATION_PREFIX}.${currentViewButton.translationKey}`)
      : t(`${TRANSLATION_PREFIX}.2Dview`);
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
      {mainButtonsConfig.map((button) => {
        const isCurrentMode = currentMapMode === button.mode;
        const compareDisabled = button.mode === MAP_MODES.COMPARE && !hasLayers;
        const isDisabled = isCurrentMode || !enabledModes.includes(button.mode) || compareDisabled;
        let opacity = 0.8;
        if (isCurrentMode) {
          opacity = 1;
        } else if (isDisabled) {
          opacity = 0.3;
        }

        return (
          <Button
            key={button.mode}
            variant="text"
            sx={{
              opacity,
              textDecoration: isCurrentMode ? 'underline' : 'none',
              textDecorationThickness: '2px',
              textUnderlineOffset: '4px',
              height: '24px !important',
              minHeight: '24px !important',
              '& .MuiButton-startIcon': {
                marginRight: '2px',
              },
            }}
            startIcon={<button.icon />}
            onClick={() => handleSetMapMode(button.mode)}
            disabled={isDisabled}
          >
            {t(`${TRANSLATION_PREFIX}.${button.translationKey}`)}
          </Button>
        );
      })}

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
        viewButtonsConfig.map((button) => {
          const isCurrentMode = currentMapMode === button.mode;
          const isDisabled = isCurrentMode || !enabledModes.includes(button.mode);
          let opacity = 0.8;
          if (isCurrentMode) {
            opacity = 1;
          } else if (isDisabled) {
            opacity = 0.3;
          }

          return (
            <Button
              key={button.mode}
              variant="text"
              sx={{
                opacity,
                textDecoration: isCurrentMode ? 'underline' : 'none',
                textDecorationThickness: '2px',
                textUnderlineOffset: '4px',
                height: '24px !important',
                minHeight: '24px !important',
                '& .MuiButton-startIcon': {
                  marginRight: '2px',
                },
              }}
              startIcon={<button.icon />}
              onClick={() => handleSetMapMode(button.mode)}
              disabled={isDisabled}
            >
              {t(`${TRANSLATION_PREFIX}.${button.translationKey}`)}
            </Button>
          );
        })
      ) : (
        <>
          <Button
            variant="text"
            sx={{
              opacity: 0.8,
              textDecoration: viewButtonsConfig.some((button) => button.mode === currentMapMode)
                ? 'underline'
                : 'none',
              textDecorationThickness: '2px',
              textUnderlineOffset: '4px',
              height: '24px !important',
              minHeight: '24px !important',
              '& .MuiButton-startIcon': {
                marginRight: '2px',
              },
              '& .MuiButton-endIcon': {
                marginLeft: '4px',
              },
            }}
            startIcon={React.createElement(getCurrentViewIcon())}
            endIcon={<ExpandMoreIcon />}
            onClick={handleMenuClick}
          >
            {getCurrentViewLabel()}
          </Button>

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
              const isDisabled = isCurrentMode || !enabledModes.includes(button.mode);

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
