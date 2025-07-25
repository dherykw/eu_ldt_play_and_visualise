import Box from '@mui/material/Box';
import MapController from '../../../components/Maps/MapController';
import MapView from '../../../components/Maps/MapView';
import { useApiService } from '../../../context/ApiServiceContext';
import type { MapInitialViewState } from '../../../components/Maps/maps.interfaces';
import 'maplibre-gl/dist/maplibre-gl.css';

interface MapsFormVisualizationProps {
  id: string | undefined;
}

function MapsFormVisualization({ id }: MapsFormVisualizationProps) {
  const apiService = useApiService();
  const initialViewState: MapInitialViewState = {
    longitude: -3.7,
    latitude: 40.0,
    zoom: 4,
    pitch: 0,
    bearing: 0,
  };

  const mapStyle = 'https://tiles.openfreemap.org/styles/liberty';
  const style = { width: '100%', height: '100%' };

  return (
    <Box
      sx={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
      }}
    >
      <MapController
        id={id}
        apiService={apiService}
        initialViewState={initialViewState}
        mapStyle={mapStyle}
        style={style}
        maxPitch={85}
        MapViewComponent={MapView}
      />
    </Box>
  );
}

export default MapsFormVisualization;
