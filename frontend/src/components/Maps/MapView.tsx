// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import * as GeoJSON from 'geojson';
import React, { CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import Map, {
  Layer,
  LayerProps,
  LngLatBoundsLike,
  MapRef,
  NavigationControl,
  Source,
  StyleSpecification,
} from 'react-map-gl/maplibre';
import useMapCapture from '../../hooks/useMapCapture';
import { getMapLibreErrorDetails } from '../../utils/mapLibreErrorsManager';
import { computeTopToBottomOrder } from '../../utils/mapUtils';
import {
  LayerWithBefore,
  LayerWithOrdering,
  MapInitialViewState,
  MapLibreErrorMessage,
  MapSource,
} from './maps.interfaces';
import { GeographicalBoundary } from '../../models/municipalities.model';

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
  readonly shouldCapture: boolean;
  readonly maxBytesForImage?: number;
  readonly onMapCaptured: (imageData: string | null, error?: string) => void;
  readonly onMapError: (error: MapLibreErrorMessage) => void;
  readonly isLoadingMapData: boolean;
  readonly onFeatureClick?: (properties: GeoJSON.GeoJsonProperties | null) => void;
  readonly combineBoundary: GeographicalBoundary;
}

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
  shouldCapture,
  maxBytesForImage,
  onMapCaptured,
  onMapError,
  isLoadingMapData,
  onFeatureClick,
  combineBoundary,
}: MapViewProps) {
  const internalMapRef = useRef<MapRef | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(initialViewState.zoom);
  const [mapLoaded, setMapLoaded] = useState(false);

  const { imageUrl, captureMap, error: captureError } = useMapCapture();

  const currentMapRef = mapRef || internalMapRef;

  useEffect(() => {
    if (shouldCapture) {
      const fallback = 2 * 1024 * 1024;
      captureMap(mapContainerRef.current, maxBytesForImage ?? fallback);
    }
  }, [shouldCapture, maxBytesForImage, captureMap]);

  useEffect(() => {
    if (imageUrl ?? captureError) {
      onMapCaptured(imageUrl, captureError ? captureError.message : undefined);
    }
  }, [imageUrl, captureError, onMapCaptured]);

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
  }, [boundsKey, watchedBounds, mapLoaded]);

  const newViewState: MapInitialViewState = {
    ...initialViewState,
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
        styleDiffing={false}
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
        interactive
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
        {sources.map((source) => (
          <Source
            key={source.id}
            id={source.id}
            type={source.type}
            data={source.data as GeoJSON.GeoJSON}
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
  maxBytesForImage: undefined,
};

export default MapView;
