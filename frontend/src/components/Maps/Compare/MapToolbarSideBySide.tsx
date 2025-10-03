import InfoOutlineIcon from '@mui/icons-material/InfoOutline';
import ThreeDRotationIcon from '@mui/icons-material/ThreeDRotation';
import { Box, Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { LayerConfig } from '../maps.interfaces';
import MapLayersDropdown from './MapLayersDropdown';
import { MAP_MODES } from '../../../config/config.const';

interface MapToolbarSideBySideProps {
  readonly layers: LayerConfig[];
  readonly setLayers: React.Dispatch<React.SetStateAction<LayerConfig[]>>;
  readonly currentMode: string;
  readonly onSetMode: (mode: string) => void;
  readonly is3DEnabled: boolean;
}

function MapToolbarSideBySide({
  layers,
  setLayers,
  currentMode,
  onSetMode,
  is3DEnabled,
}: MapToolbarSideBySideProps) {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps.buttons';

  const is2DActive = currentMode === MAP_MODES.TWO_D_VIEW;
  const is3DActive = currentMode === MAP_MODES.THREE_D_VIEW;

  let opacity3D = 0.8;
  if (is3DActive) opacity3D = 1;
  else if (!is3DEnabled) opacity3D = 0.3;
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '16px',
        marginLeft: '8px',
      }}
      data-testid="map-toolbar-side-by-side"
    >
      <MapLayersDropdown layers={layers} setLayers={setLayers} />
      <Button
        variant="text"
        startIcon={<InfoOutlineIcon />}
        onClick={() => onSetMode(MAP_MODES.TWO_D_VIEW)}
        disabled={is2DActive}
        sx={{
          textDecoration: is2DActive ? 'underline' : 'none',
          textDecorationThickness: '2px',
          textUnderlineOffset: '4px',
          opacity: is2DActive ? 1 : 0.8,
          '& .MuiButton-startIcon': { marginRight: '2px' },
        }}
      >
        {t(`${TRANSLATION_PREFIX}.2Dview`)}
      </Button>
      <Button
        variant="text"
        startIcon={<ThreeDRotationIcon />}
        onClick={() => onSetMode(MAP_MODES.THREE_D_VIEW)}
        disabled={is3DActive || !is3DEnabled}
        sx={{
          textDecoration: is3DActive ? 'underline' : 'none',
          textDecorationThickness: '2px',
          textUnderlineOffset: '4px',
          opacity: opacity3D,
          '& .MuiButton-startIcon': { marginRight: '2px' },
        }}
      >
        {t(`${TRANSLATION_PREFIX}.3Dview`)}
      </Button>
    </Box>
  );
}

export default MapToolbarSideBySide;
