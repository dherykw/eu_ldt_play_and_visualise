import CompareIcon from '@mui/icons-material/Compare';
import InfoOutlineIcon from '@mui/icons-material/InfoOutline';
import ThreeDRotationIcon from '@mui/icons-material/ThreeDRotation';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import VideocamOutlined from '@mui/icons-material/VideocamOutlined';
import ViewQuiltOutlinedIcon from '@mui/icons-material/ViewQuiltOutlined';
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
    { mode: MAP_MODES.REPORT, icon: AssessmentOutlinedIcon, translationKey: 'report' },
    { mode: MAP_MODES.SUMMARY, icon: InfoOutlineIcon, translationKey: 'summary' },
    { mode: MAP_MODES.COMPARE, icon: CompareIcon, translationKey: 'compare' },
    { mode: 'separator-1', icon: Box, translationKey: '', isSeparator: true },
    { mode: MAP_MODES.TWO_D_VIEW, icon: ViewQuiltOutlinedIcon, translationKey: '2Dview' },
    { mode: MAP_MODES.THREE_D_VIEW, icon: ThreeDRotationIcon, translationKey: '3Dview' },
    { mode: MAP_MODES.FIRST_PERSON_VIEW, icon: VideocamOutlined, translationKey: '1stPersonView' },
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
            }}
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
