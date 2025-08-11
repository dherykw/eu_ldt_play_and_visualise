import { LayerProps } from 'react-map-gl/maplibre';
import { CustomError } from '../../services/api';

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
  longitude: number;
  latitude: number;
  zoom: number;
  pitch?: number;
  bearing?: number;
};
export interface MapSource {
  id: string;
  type: 'geojson';
  data: unknown;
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

export interface UseSourcesDataHookResult {
  mapSources: MapSource[];
  isLoadingMapData: boolean;
  mapErrors: MapError[];
}
