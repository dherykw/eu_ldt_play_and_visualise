// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { FieldArrayWithId } from 'react-hook-form';
import { LayerProps } from 'react-map-gl/maplibre';
import { MapLayer, MapPlot, MapsFormData } from '../../models/maps.model';
import { GeographicalBoundary } from '../../models/municipalities.model';
import { CustomError } from '../../services/api';

export interface MapStyleInfo {
  fonts: string[];
}

export interface SourceConfig {
  id: string;
  type: string;
  url: string;
  [key: string]: unknown;
}

export interface LayerConfig {
  id: string;
  configuration: {
    type: LayerProps['type'];
    [key: string]: string;
  };
  rhfId: string;
}

export type MapInitialViewState = {
  bounds?: [[number, number], [number, number]];
  zoom: number;
  pitch?: number;
  bearing?: number;
};
export interface MapSource {
  id: string;
  type: 'geojson';
  data: unknown;
  attribution?: string;
}

export interface LayerResponse {
  id: string;
}

export interface MapDataResponse {
  layers: LayerResponse[];
}

export interface MapError {
  id: string;
  type: 'map' | 'layer';
  error: CustomError;
}

export interface MapBatchData {
  id: string;
  batch: {
    parameters: { id: string; name: string; type: string; unit: string; values: string[] }[];
    executions: { id: string; parameters: { id: string; value: string }[] }[];
  };
}

export interface UseSourcesDataHookResult {
  mapSources: MapSource[];
  isLoadingMapData: boolean;
  mapErrors: MapError[];
  batchData: MapBatchData[];
}

export interface BaseMapFormProps {
  readonly validateName: (value: string) => Promise<boolean | string>;
  readonly expandedSections: Record<string, boolean>;
  readonly onToggleSection: (section: string) => void;
  readonly onAddLayer: () => void;
  readonly onAddPlot: () => void;
  readonly layerForm?: React.ReactNode;
  readonly plotForm?: React.ReactNode;
  readonly layers: FieldArrayWithId<MapsFormData, 'layers', 'rhfId'>[];
  readonly plots: FieldArrayWithId<MapsFormData, 'plots', 'id'>[];
  readonly mapErrors: MapError[];
  readonly onEditLayer: (layer: MapLayer) => void;
  readonly onDeleteLayer: (layer: MapLayer) => void;
  readonly onToggleLayerVisibility: (layer: MapLayer) => void;
  readonly showLayerForm: boolean;
  readonly showPlotForm: boolean;
  readonly isReadOnly: boolean;
  readonly disableExportButton: boolean;
  readonly onEditPlot?: (plot: MapPlot) => void;
  readonly onDeletePlot?: (plot: MapPlot) => void;
  readonly onTogglePlotVisibility?: (plot: MapPlot) => void;
}

export type LayerWithBefore = { id: string; beforeKey?: string };
export type LayerWithOrdering = LayerProps & { beforeKey?: string };

export interface MapLibreErrorEvent {
  error?: {
    message?: string;
    status?: number;
    url?: string;
  };
  sourceId?: string;
}

export interface MapLibreErrorMessage {
  type: string;
  domain: string | null;
}

export interface MapPosition extends GeographicalBoundary {
  bearing?: number;
}

export interface OrientationData {
  alpha: number | null;
  beta: number | null;
  gamma: number | null;
  absolute: boolean;
}

export interface TrackingError {
  code: string;
  isPermanent: boolean;
}

export interface MapTrackingState {
  isTracking: boolean;
  currentGPS: GeolocationCoordinates | null;
  orientation: OrientationData | null;
  errorGPS: TrackingError | null;
  errorOrientation: TrackingError | null;
  bearing: number;
}
