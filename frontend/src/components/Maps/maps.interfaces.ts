export interface SourceConfig {
  id: string;
  type: string;
  url: string;
  [key: string]: unknown;
}

export interface LayerConfig {
  id: string;
  source: string;
  type: string;
  [key: string]: unknown;
}

export type MapInitialViewState = {
  longitude: number;
  latitude: number;
  zoom: number;
  pitch?: number;
  bearing?: number;
};
