import { StyleSpecification } from 'react-map-gl/maplibre';
import { CSSProperties } from 'react';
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
}: MapCompareProps): React.ReactElement {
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
      />
    </>
  );
}

export default MapCompare;

MapCompare.defaultProps = {
  mapStyleData: undefined,
  maxPitch: undefined,
  onFeatureClick: undefined,
};
