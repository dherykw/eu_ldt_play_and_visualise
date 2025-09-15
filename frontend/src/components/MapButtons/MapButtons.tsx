import CompareIcon from '@mui/icons-material/Compare';
import InfoOutlineIcon from '@mui/icons-material/InfoOutline';
import LanguageOutlinedIcon from '@mui/icons-material/LanguageOutlined';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import ThreeDRotationIcon from '@mui/icons-material/ThreeDRotation';
import TuneIcon from '@mui/icons-material/Tune';
import { Box, Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { MAP_MODES } from '../../config/config.const';

interface MapButtonsProps {
  readonly handleSetMapMode: (mode: string) => void;
  readonly currentMapMode: string;
}

interface MapButtonConfig {
  mode: string;
  icon: React.ElementType;
  translationKey: string;
  isSeparator?: boolean;
}

function MapButtons({ handleSetMapMode, currentMapMode }: MapButtonsProps) {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps.buttons';

  const enabledModes = [MAP_MODES.TWO_D_VIEW, MAP_MODES.COMPARE];

  const buttonsConfig: MapButtonConfig[] = [
    { mode: MAP_MODES.SUMMARY, icon: TuneIcon, translationKey: 'summary' },
    { mode: MAP_MODES.COMPARE, icon: CompareIcon, translationKey: 'compare' },
    { mode: MAP_MODES.LAYERS, icon: LayersOutlinedIcon, translationKey: 'layers' },
    { mode: MAP_MODES.LANGUAGE, icon: LanguageOutlinedIcon, translationKey: 'language' },
    { mode: MAP_MODES.MAP_SETTINGS, icon: InfoOutlineIcon, translationKey: 'mapSettings' },
    { mode: 'separator-1', icon: Box, translationKey: '', isSeparator: true }, // Unique key for separator
    { mode: MAP_MODES.TWO_D_VIEW, icon: InfoOutlineIcon, translationKey: '2Dview' },
    { mode: MAP_MODES.THREE_D_VIEW, icon: ThreeDRotationIcon, translationKey: '3Dview' },
    { mode: MAP_MODES.FIRST_PERSON_VIEW, icon: InfoOutlineIcon, translationKey: '1stPersonView' },
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'row', gap: 1 }} data-testid="map-actions-buttons">
      {buttonsConfig.map((button) => {
        if (button.isSeparator) {
          return (
            <Box
              key={button.mode}
              sx={{
                width: '3px',
                backgroundColor: '#C4C9CF',
                marginRight: '8px',
                marginLeft: '8px',
              }}
            />
          );
        }

        const isCurrentMode = currentMapMode === button.mode;
        const isDisabled = !enabledModes.includes(button.mode) && !isCurrentMode;
        let opacity = 0.6;
        if (isCurrentMode) {
          opacity = 1;
        } else if (isDisabled) {
          opacity = 0.3;
        }

        return (
          <Button
            key={button.mode}
            variant="text"
            sx={{ opacity }}
            startIcon={<button.icon />}
            onClick={() => handleSetMapMode(button.mode)}
            disabled={isDisabled}
          >
            {t(`${TRANSLATION_PREFIX}.${button.translationKey}`)}
          </Button>
        );
      })}
    </Box>
  );
}

export default MapButtons;
