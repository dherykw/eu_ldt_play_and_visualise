import InfoOutlineIcon from '@mui/icons-material/InfoOutline';
import ThreeDRotationIcon from '@mui/icons-material/ThreeDRotation';
import { Box } from '@mui/material';
import { useTranslation } from 'react-i18next';
import PVButton from '../../PVButton/PVButton';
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
      sx={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '16px',
        marginLeft: '8px',
        height: '30px',
      }}
      data-testid="map-toolbar-side-by-side"
    >
      <MapLayersDropdown layers={layers} setLayers={setLayers} />
      <PVButton
        variants={{ type: 'tertiary', scope: 'mapCompare' }}
        // modifiers={{ disabled: true }}
        disabled
      >
        <InfoOutlineIcon fontSize="small" />
        {t(`${TRANSLATION_PREFIX}.2Dview`)}
      </PVButton>
      <PVButton
        variants={{ type: 'tertiary', scope: 'mapCompare' }}
        modifiers={{ disabled: true }}
        disabled
      >
        <ThreeDRotationIcon fontSize="small" />
        {t(`${TRANSLATION_PREFIX}.3Dview`)}
      </PVButton>
    </Box>
  );
}

export default MapToolbarSideBySide;
