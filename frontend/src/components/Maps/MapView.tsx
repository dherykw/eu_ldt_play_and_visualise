import React, { useRef, useEffect, CSSProperties, useState, useMemo } from 'react';
import Map, {
  Source,
  Layer,
  NavigationControl,
  MapRef,
  LayerProps,
  StyleSpecification,
} from 'react-map-gl/maplibre';
import * as GeoJSON from 'geojson';
import { MapInitialViewState, MapSource, MapError } from './maps.interfaces';
import useMapCapture from '../../hooks/useMapCapture';

export const DEFAULT_MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron';

export interface MapViewProps {
  readonly sources: MapSource[];
  readonly layers: LayerProps[];
  readonly initialViewState: MapInitialViewState;
  readonly mapStyleData: StyleSpecification | undefined;
  readonly style: CSSProperties;
  readonly maxPitch?: number;
  readonly mapRef: React.RefObject<MapRef | null>;
  readonly shouldCapture: boolean;
  readonly onMapCaptured: (imageData: string | null, error?: string) => void;
  readonly onMapError: (error: MapError) => void;
  readonly isLoadingMapData: boolean;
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

type LayerWithOrdering = LayerProps & { beforeKey?: string };
type LayerWithBefore = { id: string; beforeKey?: string };

function hasStringId(l: Partial<LayerWithOrdering>): l is LayerWithOrdering & { id: string } {
  return typeof l.id === 'string' && l.id.length > 0;
}

function computeTopToBottomOrder(ls: LayerWithBefore[]): string[] {
  const tops = ls.filter((l) => !l.beforeKey);
  const byBefore = new globalThis.Map<string, LayerWithBefore[]>();
  ls.forEach((l) => {
    if (l.beforeKey) {
      const arr = byBefore.get(l.beforeKey) ?? [];
      arr.push(l);
      byBefore.set(l.beforeKey, arr);
    }
  });

  const chains = tops.map((top) => {
    const chain: string[] = [top.id];
    let current = top.id;
    const seen = new Set<string>([current]);
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const nexts = byBefore.get(current) ?? [];
      const next = nexts.find((n) => !seen.has(n.id));
      if (!next) break;
      chain.push(next.id);
      seen.add(next.id);
      current = next.id;
    }
    return chain;
  });

  const inChains = new Set<string>(chains.flat());
  const orphans = ls.filter((l) => !inChains.has(l.id)).map((l) => l.id);
  return chains.flat().concat(orphans);
}

function MapView({
  sources,
  layers,
  initialViewState,
  mapStyleData,
  style,
  maxPitch,
  mapRef,
  shouldCapture,
  onMapCaptured,
  onMapError,
  isLoadingMapData,
}: MapViewProps) {
  const internalMapRef = useRef<MapRef | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(initialViewState.zoom);

  const { imageUrl, captureMap, error: captureError } = useMapCapture();

  const currentMapRef = mapRef || internalMapRef;

  useEffect(() => {
    if (shouldCapture) {
      captureMap(mapContainerRef.current);
    }
  }, [shouldCapture, captureMap]);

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

  return (
    <div
      ref={mapContainerRef}
      style={{ ...style, position: 'relative' }}
      data-testid="map-view-container"
    >
      {isLoadingMapData && (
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
        initialViewState={initialViewState}
        style={{ width: '100%', height: '100%' }}
        mapStyle={mapStyleData ?? DEFAULT_MAP_STYLE}
        maxPitch={maxPitch}
        onMove={(event) => setZoom(event.viewState.zoom)}
        canvasContextAttributes={{ preserveDrawingBuffer: true }}
        renderWorldCopies={false}
        onError={(e) => {
          const mapError = {
            type: 'map' as MapError['type'],
            id: 'map-load-error',
            error: {
              message: e.error?.message || 'Unknown map error',
              code: 'map-load-error',
              name: e.error?.name || 'MapError',
            },
          };
          onMapError(mapError);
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
  maxPitch: undefined,
};

export default MapView;
