export interface LayerIdentifier {
  id: string;
  configuration: { [key: string]: unknown };
}

export interface MapDataResponse {
  id: string | undefined;
  layers: LayerIdentifier[];
}
