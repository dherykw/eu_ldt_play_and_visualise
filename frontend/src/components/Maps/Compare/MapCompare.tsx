import { StyleSpecification } from 'react-map-gl/maplibre';
import { CSSProperties, useEffect, useMemo, useState } from 'react';
import {
  LayerConfig,
  MapInitialViewState,
  MapLibreErrorMessage,
  MapSource,
} from '../maps.interfaces';
import { MapViewProps } from '../MapView';
import MapCompareOne from './MapCompareOne';
import { mergeVisibilityFromCompare } from '../../../utils/mapCompareLayers';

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
    <>
      <MapCompareOne
        MapViewComponent={MapViewComponent}
        sources={sources}
        layers={layers}
        interactiveLayers={interactiveLayers ?? []}
        initialViewState={initialViewState}
        mapStyleData={mapStyleData}
        style={style}
        maxPitch={maxPitch}
        onMapError={onMapError}
        isLoadingMapData={isLoadingMapData}
        onFeatureClick={onFeatureClick}
        onLayersChange={setLeftLayers}
      />
      <MapCompareOne
        MapViewComponent={MapViewComponent}
        sources={sources}
        layers={layers}
        interactiveLayers={interactiveLayers ?? []}
        initialViewState={initialViewState}
        mapStyleData={mapStyleData}
        style={style}
        maxPitch={maxPitch}
        onMapError={onMapError}
        isLoadingMapData={isLoadingMapData}
        onFeatureClick={onFeatureClick}
        onLayersChange={setRightLayers}
      />
    </>
  );
}

export default MapCompare;

MapCompare.defaultProps = {
  mapStyleData: undefined,
  maxPitch: undefined,
  onFeatureClick: undefined,
  onComparedLayersChange: undefined,
};
