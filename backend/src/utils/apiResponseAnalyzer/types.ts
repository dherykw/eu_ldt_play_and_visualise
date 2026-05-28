// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
export interface BatchParameterResponse {
  id: string;
  name: string;
  type: string;
  unit: string;
  values: string[];
}

export interface BatchExecutionResponse {
  id: string;
  parameters: {id: string; value: string}[];
}

export interface BatchResponse {
  batch: {
    parameters: BatchParameterResponse[];
    executions: BatchExecutionResponse[];
  } | null;
  errors: string[];
}

export type ApiHeaders = Readonly<Record<string, string>>;

export interface RawApiResponse {
  body: ArrayBuffer;
  headers: ApiHeaders;
  errors: string[];
  batch?: BatchResponse | null;
}

export type SuperType = 'BINARY' | 'JSON_LIKE' | 'TEXT' | 'EMPTY';

export const SUPER_TYPES = {
  BINARY: 'BINARY',
  JSON_LIKE: 'JSON_LIKE',
  TEXT: 'TEXT',
  EMPTY: 'EMPTY',
} as const;

export const SPECIFIC_TYPES = {
  APPLICATION_OCTET_STREAM: 'application/octet-stream',
  GENERIC_JSON: 'GENERIC_JSON',
  PLAIN_TEXT: 'PLAIN_TEXT',
  EMPTY: 'EMPTY',
  MAP_STYLE: 'MAP_STYLE',
  NGSI_LD: 'NGSI_LD',
  TILE_JSON: 'TILE_JSON',
  GEO_JSON: 'GEO_JSON',
  FIWARE_NGSI_V2: 'FIWARE_NGSI_V2',
  COLUMNAR_JSON: 'COLUMNAR_JSON',
  ROW_ORIENTED_JSON: 'ROW_ORIENTED_JSON',
} as const;

export const CONTENT_TYPES = {
  APPLICATION_JSON: 'application/json',
  TEXT_JSON: 'text/json',
  TEXT_PLAIN: 'text/plain',
  IMAGE_PNG: 'image/png',
  APPLICATION_VND_GEO_JSON: 'application/vnd.geo+json',
  APPLICATION_GEO_JSON: 'application/geo+json',
} as const;

export interface DataTypeResult {
  specificType: string;
  genericType: SuperType | 'NONE';
}

export type AnalysisResult =
  | { success: true; value: DataTypeResult }
  | { success: false };

export type AtomicAnalyzer<T_Payload> = (payload: T_Payload) => AnalysisResult;

export type JsonLikePayload =
  | Readonly<Record<string, unknown>>
  | Readonly<Record<string, ReadonlyArray<unknown>>>;

export type SpecializedAnalyzer<T_Payload> = AtomicAnalyzer<T_Payload>;

export type TriageResult<T_Payload> = {
  superType: SuperType;
  payload: T_Payload;
};

export type DispatchMap = Readonly<
  Record<
    SuperType,
    | SpecializedAnalyzer<ArrayBuffer>
    | SpecializedAnalyzer<JsonLikePayload>
    | SpecializedAnalyzer<string>
  >
>;
