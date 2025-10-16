import { Box } from '@mui/material';
import { CSSProperties, useEffect, useMemo, useState } from 'react';
import { StyleSpecification } from 'react-map-gl/maplibre';
import { mergeVisibilityFromCompare } from '../../../utils/mapCompareLayers';
import {
  LayerConfig,
  MapInitialViewState,
  MapLibreErrorMessage,
  MapSource,
} from '../maps.interfaces';
import { MapViewProps } from '../MapView';
import MapCompareOne from './MapCompareOne';

interface MapCompareProps {
  readonly MapViewComponent: React.ComponentType<MapViewProps>;
  readonly sources: MapSource[];
  readonly layers: LayerConfig[];
  readonly interactiveLayers: string[];
  readonly initialViewState: MapInitialViewState;
  readonly mapStyleData?: StyleSpecification;
  readonly style: CSSProperties;
  readonly maxPitch?: number;
  readonly onMapError: (error: MapLibreErrorMessage) => void;
  readonly isLoadingMapData: boolean;
  readonly onFeatureClick?: (properties: GeoJSON.GeoJsonProperties | null) => void;
  readonly onComparedLayersChange?: (layers: LayerConfig[]) => void;
}

function MapCompare({
  MapViewComponent,
  sources,
  layers,
  interactiveLayers,
  initialViewState,
  mapStyleData,
  style,
  maxPitch,
  onMapError,
  isLoadingMapData,
  onFeatureClick,
  onComparedLayersChange,
}: MapCompareProps): React.ReactElement {
  const [leftLayers, setLeftLayers] = useState<LayerConfig[]>(layers);
  const [rightLayers, setRightLayers] = useState<LayerConfig[]>(layers);

  useEffect(() => {
    setLeftLayers(layers);
    setRightLayers(layers);
  }, [layers]);

  const compared = useMemo(
    () => mergeVisibilityFromCompare(layers, leftLayers, rightLayers),
    [layers, leftLayers, rightLayers],
  );

  useEffect(() => {
    onComparedLayersChange?.(compared);
  }, [compared, onComparedLayersChange]);

  return (
    <Box
      sx={{
        padding: '0px 16px 16px 16px',
        display: 'flex',
        flexDirection: 'row',
        width: '100%',
        gap: '8px',
        overflow: 'hidden',
      }}
      data-testid="map-compare"
    >
      <Box
        sx={{
          width: '100%',
          border: '1px solid #C4C9CF',
          borderTopLeftRadius: '8px',
          borderBottomLeftRadius: '8px',
        }}
      >
        <MapCompareOne
          MapViewComponent={MapViewComponent}
          sources={sources}
          layers={layers}
          interactiveLayers={interactiveLayers ?? []}
          initialViewState={initialViewState}
          mapStyleData={mapStyleData}
          style={{ ...style, borderBottomLeftRadius: '8px' }}
          maxPitch={maxPitch}
          onMapError={onMapError}
          isLoadingMapData={isLoadingMapData}
          onFeatureClick={onFeatureClick}
          onLayersChange={setLeftLayers}
        />
      </Box>
      <Box
        sx={{
          width: '100%',
          border: '1px solid #C4C9CF',
          borderTopRightRadius: '8px',
          borderBottomRightRadius: '8px',
        }}
      >
        <MapCompareOne
          MapViewComponent={MapViewComponent}
          sources={sources}
          layers={layers}
          interactiveLayers={interactiveLayers ?? []}
          initialViewState={initialViewState}
          mapStyleData={mapStyleData}
          style={{ ...style, borderBottomRightRadius: '8px' }}
          maxPitch={maxPitch}
          onMapError={onMapError}
          isLoadingMapData={isLoadingMapData}
          onFeatureClick={onFeatureClick}
          onLayersChange={setRightLayers}
        />
      </Box>
    </Box>
  );
}

export default MapCompare;

MapCompare.defaultProps = {
  mapStyleData: undefined,
  maxPitch: undefined,
  onFeatureClick: undefined,
  onComparedLayersChange: undefined,
};
