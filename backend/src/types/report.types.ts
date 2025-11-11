import { MapScope } from './map.types.js';

export interface ReportBody {
  name: string;
  description: string;
  scope: MapScope;
  layers: string[];
  plots: string[];
  frecuency: string;
}

export interface ReportCreationData {
  name: string;
  description: string;
  map_id: string;
  owner_id: string;
  scope: MapScope;
  layers: string[];
  plots: string[];
  frecuency: string;
}

export interface ReportResponseData {
  id: string;
  name: string;
  description: string;
  owner: string;
  scope: MapScope;
  layers: string[];
  plots: string[];
  frecuency: string;
}
