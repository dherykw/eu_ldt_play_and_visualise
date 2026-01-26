export type GeoJSONPosition = [number, number];
export type GeoJSONPoint = GeoJSONPosition;
export type GeoJSONMultiPoint = GeoJSONPosition[];
export type GeoJSONPolygon = GeoJSONPosition[][];
export type GeoJSONMultiPolygon = GeoJSONPolygon[];

export type BBox = { minX: number; maxX: number; minZ: number; maxZ: number };

export interface FeatureGeometry {
  type?: 'Polygon' | 'MultiPolygon' | 'Point' | 'MultiPoint';
  coordinates?: GeoJSONPolygon | GeoJSONMultiPolygon | GeoJSONPoint | GeoJSONMultiPoint;
}

export interface FeatureProperties {
  initial_uv?: string | number;
  name?: string;
  height?: number | string;
  radius?: number | string;
  vr_height?: number | string;
  vr_radius?: number | string;
  vr_color?: string;
  color?: string;
  vr_text?: string;
  vr_text_size?: number | string;
  vr_id?: string | number;
  id?: string | number;
  osm_id?: string | number;
  fid?: string | number;
  feature_id?: string | number;
  [key: string]: unknown;
}

export interface GeoJSONFeature {
  geometry?: FeatureGeometry;
  properties?: FeatureProperties;
}

export interface GeoJSONFile {
  features?: GeoJSONFeature[];
  data?: { features?: GeoJSONFeature[] };
}

export type LonLatBounds = { minLon: number; minLat: number; maxLon: number; maxLat: number };
