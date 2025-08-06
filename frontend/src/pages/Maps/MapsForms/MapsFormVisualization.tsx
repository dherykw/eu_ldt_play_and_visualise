import Box from '@mui/material/Box';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MapRef } from 'react-map-gl/maplibre';
import MapController from '../../../components/Maps/MapController';
import type { MapInitialViewState } from '../../../components/Maps/maps.interfaces';
import MapView from '../../../components/Maps/MapView';
import { useApiService } from '../../../context/ApiServiceContext';
import { MapLayer } from '../../../models/maps.model';

interface MapsFormVisualizationProps {
  id: string | undefined;
  mapStyle: string;
  mapRef: React.RefObject<MapRef | null>;
  shouldCapture: boolean;
  onMapCaptured: (imageData: string | null, error?: string) => void;
  layers: MapLayer[];
}

function MapsFormVisualization({
  id,
  mapStyle,
  mapRef,
  shouldCapture,
  onMapCaptured,
  layers,
}: MapsFormVisualizationProps) {
  const apiService = useApiService();
  const initialViewState: MapInitialViewState = {
    longitude: -3.7,
    latitude: 40.0,
    zoom: 4,
    pitch: 0,
    bearing: 0,
  };

  const style = { width: '1024px', height: '768px' };

  return (
    <Box
      sx={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'auto',
      }}
    >
      <pre style={{ display: 'none' }}>{JSON.stringify(layers, null, 2)}</pre>
      <MapController
        id={id}
        apiService={apiService}
        initialViewState={initialViewState}
        mapStyle={mapStyle}
        style={style}
        maxPitch={0}
        MapViewComponent={MapView}
        mapRef={mapRef}
        shouldCapture={shouldCapture}
        onMapCaptured={onMapCaptured}
      />
    </Box>
  );
}

export default MapsFormVisualization;
