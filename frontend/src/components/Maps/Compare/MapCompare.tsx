import { StyleSpecification } from 'react-map-gl/maplibre';
import { CSSProperties, useEffect, useMemo, useState } from 'react';
import { LayerConfig, MapLibreErrorMessage, MapSource } from '../maps.interfaces';
import { MapViewProps } from '../MapView';
import MapCompareOne from './MapCompareOne';
import { mergeVisibilityFromCompare } from '../../../utils/mapCompareLayers';
import { GeographicalBoundary } from '../../../models/municipalities.model';

interface MapCompareProps {
  readonly MapViewComponent: React.ComponentType<MapViewProps>;
  readonly sources: MapSource[];
  readonly layers: LayerConfig[];
  readonly interactiveLayers: string[];
  readonly mapStyleData?: StyleSpecification;
  readonly style: CSSProperties;
  readonly onMapError: (error: MapLibreErrorMessage) => void;
  readonly isLoadingMapData: boolean;
  readonly onFeatureClick?: (properties: GeoJSON.GeoJsonProperties | null) => void;
  readonly onComparedLayersChange?: (layers: LayerConfig[]) => void;
  readonly is3DEnabled: boolean;
  readonly combineBoundary: GeographicalBoundary;
}

function MapCompare({
  MapViewComponent,
  sources,
  layers,
  interactiveLayers,
  mapStyleData,
  style,
  onMapError,
  isLoadingMapData,
  onFeatureClick,
  onComparedLayersChange,
  is3DEnabled,
  combineBoundary,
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
        mapStyleData={mapStyleData}
        style={style}
        onMapError={onMapError}
        isLoadingMapData={isLoadingMapData}
        onFeatureClick={onFeatureClick}
        onLayersChange={setLeftLayers}
        is3DEnabled={is3DEnabled}
        combineBoundary={combineBoundary}
      />
      <MapCompareOne
        MapViewComponent={MapViewComponent}
        sources={sources}
        layers={layers}
        interactiveLayers={interactiveLayers ?? []}
        mapStyleData={mapStyleData}
        style={style}
        onMapError={onMapError}
        isLoadingMapData={isLoadingMapData}
        onFeatureClick={onFeatureClick}
        onLayersChange={setRightLayers}
        is3DEnabled={is3DEnabled}
        combineBoundary={combineBoundary}
      />
    </>
  );
}

export default MapCompare;

MapCompare.defaultProps = {
  mapStyleData: undefined,
  onFeatureClick: undefined,
  onComparedLayersChange: undefined,
};
