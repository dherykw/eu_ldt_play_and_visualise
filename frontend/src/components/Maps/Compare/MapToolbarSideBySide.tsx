import InfoOutlineIcon from '@mui/icons-material/InfoOutline';
import ThreeDRotationIcon from '@mui/icons-material/ThreeDRotation';
import { Box, Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { LayerConfig } from '../maps.interfaces';
import MapLayersDropdown from './MapLayersDropdown';

interface MapToolbarSideBySideProps {
  readonly layers: LayerConfig[];
  readonly setLayers: React.Dispatch<React.SetStateAction<LayerConfig[]>>;
}

function MapToolbarSideBySide({ layers, setLayers }: MapToolbarSideBySideProps) {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps.buttons';

  return (
    <Box
      sx={{ display: 'flex', flexDirection: 'row', gap: 1, marginLeft: '8px' }}
      data-testid="map-toolbar-side-by-side"
    >
      <MapLayersDropdown layers={layers} setLayers={setLayers} />
      <Button variant="text" startIcon={<InfoOutlineIcon />} disabled>
        {t(`${TRANSLATION_PREFIX}.2Dview`)}
      </Button>
      <Button variant="text" sx={{ opacity: 0.6 }} startIcon={<ThreeDRotationIcon />} disabled>
        {t(`${TRANSLATION_PREFIX}.3Dview`)}
      </Button>
    </Box>
  );
}

export default MapToolbarSideBySide;
