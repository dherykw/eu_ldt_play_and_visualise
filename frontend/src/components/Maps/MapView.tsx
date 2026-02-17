// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import * as GeoJSON from 'geojson';
import React, { CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Map, {
  Layer,
  LayerProps,
  LngLatBoundsLike,
  MapRef,
  NavigationControl,
  Source,
  StyleSpecification,
} from 'react-map-gl/maplibre';
import { getMapLibreErrorDetails } from '../../utils/mapLibreErrorsManager';
import { computeTopToBottomOrder } from '../../utils/mapUtils';
import {
  LayerWithBefore,
  LayerWithOrdering,
  MapInitialViewState,
  MapLibreErrorMessage,
  MapPosition,
  MapSource,
} from './maps.interfaces';

export const DEFAULT_MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron';

export interface MapViewProps {
  readonly sources: MapSource[];
  readonly layers: LayerProps[];
  readonly interactiveLayers: string[];
  readonly initialViewState: MapInitialViewState;
  readonly mapStyleData: StyleSpecification | undefined;
  readonly style: CSSProperties;
  readonly maxPitch: number;
  readonly mapRef: React.RefObject<MapRef | null>;
  readonly onMapError: (error: MapLibreErrorMessage) => void;
  readonly isLoadingMapData: boolean;
  readonly onFeatureClick?: (properties: GeoJSON.GeoJsonProperties | null) => void;
  readonly combineBoundary: MapPosition;
}

interface MissingImageEvent {
  target: maplibregl.Map;
  id: string;
}

const transparentPixel = {
  width: 1,
  height: 1,
  data: new Uint8Array([0, 0, 0, 0]),
};

function ZoomLevelIndicator({ currentZoom }: { readonly currentZoom: number }) {
  return (
    <div
      data-testid="zoom-level-indicator"
      className="map-zoom-level-indicator"
      style={{
        position: 'absolute',
        top: 10,
        right: 50,
        background: 'rgba(0, 0, 0, 0.5)',
        color: 'white',
        padding: '5px 10px',
        borderRadius: 4,
        fontSize: 14,
      }}
    >
      Zoom: {currentZoom.toFixed(2)}
    </div>
  );
}

function hasStringId(l: Partial<LayerWithOrdering>): l is LayerWithOrdering & { id: string } {
  return typeof l.id === 'string' && l.id.length > 0;
}

function MapView({
  sources,
  layers,
  interactiveLayers,
  initialViewState,
  mapStyleData,
  style,
  maxPitch,
  mapRef,
  onMapError,
  isLoadingMapData,
  onFeatureClick,
  combineBoundary,
}: MapViewProps) {
  console.log('Rendering MapView with sources:', sources);
  const internalMapRef = useRef<MapRef | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(initialViewState.zoom);
  const [mapLoaded, setMapLoaded] = useState(false);

  const currentMapRef = mapRef || internalMapRef;

  const handleMissingImage = useCallback((event: MissingImageEvent) => {
    const map = event.target;
    const missingImageId = event.id;
    map.addImage(missingImageId, transparentPixel);
  }, []);

  const orderedLayers = useMemo(() => {
    const simplified: LayerWithBefore[] = (layers as Partial<LayerWithOrdering>[])
      .filter(hasStringId)
      .map((l) => ({ id: l.id, beforeKey: l.beforeKey ?? undefined }));

    if (!simplified.length) return layers;

    const topToBottom = computeTopToBottomOrder(simplified);
    const bottomToTop = [...topToBottom].reverse();

    const pos = new globalThis.Map(bottomToTop.map((id, i) => [id, i]));

    return [...layers].sort((a, b) => {
      const ai = pos.get(a.id as string) ?? Number.MAX_SAFE_INTEGER;
      const bi = pos.get(b.id as string) ?? Number.MAX_SAFE_INTEGER;
      return ai - bi;
    });
  }, [layers]);

  const uniqueSources = useMemo(() => {
    const seen = new Set();
    return sources.filter((source) => {
      if (seen.has(source.id)) return false;
      seen.add(source.id);
      return true;
    });
  }, [sources]);

  const prevBoundsKeyRef = useRef<string>('');
  const watchedBounds: LngLatBoundsLike = [
    [combineBoundary.minLongitude, combineBoundary.minLatitude],
    [combineBoundary.maxLongitude, combineBoundary.maxLatitude],
  ];
  const boundsKey = useMemo(
    () => (watchedBounds ? JSON.stringify(watchedBounds) : ''),
    [watchedBounds],
  );

  useEffect(() => {
    if (!watchedBounds || !mapLoaded) return;

    if (prevBoundsKeyRef.current === boundsKey) return;
    prevBoundsKeyRef.current = boundsKey;

    const map = currentMapRef.current?.getMap();
    if (!map) return;

    map.fitBounds(watchedBounds, {
      padding: 20,
      duration: 3000,
      easing: (t) => t,
    });

    map.on('styleimagemissing', handleMissingImage);
  }, [boundsKey, watchedBounds, mapLoaded, handleMissingImage]);

  const newViewState: MapInitialViewState = {
    ...initialViewState,
    bearing: combineBoundary.bearing ?? initialViewState.bearing ?? 0,
    pitch: initialViewState.pitch ?? 0,
    bounds: [
      [combineBoundary.minLongitude, combineBoundary.minLatitude],
      [combineBoundary.maxLongitude, combineBoundary.maxLatitude],
    ],
  };

  return (
    <div
      ref={mapContainerRef}
      style={{ ...style, position: 'relative' }}
      data-testid="map-view-container"
    >
      {(isLoadingMapData || !mapLoaded) && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            width: '100%',
            textAlign: 'center',
            zIndex: -1,
          }}
        >
          Loading map...
        </div>
      )}
      <Map
        ref={currentMapRef}
        initialViewState={newViewState}
        style={{ ...style }}
        mapStyle={mapStyleData ?? DEFAULT_MAP_STYLE}
        maxPitch={maxPitch}
        onMove={(event) => setZoom(event.viewState.zoom)}
        onLoad={() => {
          setMapLoaded(true);
          if (currentMapRef.current) {
            setZoom(currentMapRef.current.getMap().getZoom());
          }
        }}
        canvasContextAttributes={{ preserveDrawingBuffer: true }}
        renderWorldCopies={false}
        interactive={true}
        dragRotate={true}
        touchZoomRotate={true}
        keyboard={true}
        interactiveLayerIds={interactiveLayers}
        onMouseEnter={(e) => {
          if (e.features?.length) {
            e.target.getCanvas().style.cursor = 'pointer';
          }
        }}
        onMouseLeave={(e) => {
          e.target.getCanvas().style.cursor = '';
        }}
        onClick={(e) => {
          if (e.features?.length) {
            onFeatureClick?.(e.features[0].properties);
          }
        }}
        onError={(e) => {
          onMapError(getMapLibreErrorDetails(e));
        }}
      >
        {uniqueSources.map((source) => (
          <Source
            key={source.id}
            id={source.id}
            type={source.type}
            data={source.data as GeoJSON.GeoJSON}
            attribution={source.attribution ?? undefined}
          />
        ))}
        {orderedLayers.map((layer: LayerWithOrdering) => {
          const { beforeId, beforeKey, ...rest } = layer;
          const map = mapRef.current?.getMap();
          if (map?.getLayer(layer.id as string)) {
            map.removeLayer(layer.id as string);
          }

          // eslint-disable-next-line react/jsx-props-no-spreading
          return <Layer key={rest.id} {...(rest as LayerProps)} />;
        })}
        <ZoomLevelIndicator currentZoom={zoom} />
        <NavigationControl visualizePitch showCompass showZoom position="top-right" />
      </Map>
    </div>
  );
}

MapView.defaultProps = {
  onFeatureClick: undefined,
};

export default MapView;
