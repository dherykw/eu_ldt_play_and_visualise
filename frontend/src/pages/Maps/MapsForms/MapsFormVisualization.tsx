import Box from '@mui/material/Box';
import MapView from '../../../components/Maps/MapView';
import type { MapInitialViewState } from '../../../components/Maps/MapView';
import 'maplibre-gl/dist/maplibre-gl.css';

function MapsFormVisualization() {
  const initialViewState: MapInitialViewState = {
    longitude: -3.7, // Centro aproximado de España
    latitude: 40.0,
    zoom: 4,
    // pitch: 60,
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
      <MapView
        sources={[]}
        layers={[]}
        initialViewState={initialViewState}
        mapStyle={mapStyle}
        style={style}
        maxPitch={85}
      />
    </Box>
  );
}

export default MapsFormVisualization;
