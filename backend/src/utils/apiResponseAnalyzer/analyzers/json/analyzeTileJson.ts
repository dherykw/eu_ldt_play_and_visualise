// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import {
  AtomicAnalyzer,
  AnalysisResult,
  DataTypeResult,
  SPECIFIC_TYPES,
  SUPER_TYPES,
} from '../../types.js';

export const analyzeTileJson: AtomicAnalyzer<
  Readonly<Record<string, unknown>>
> = (payload: Readonly<Record<string, unknown>>): AnalysisResult => {
  if (
    payload &&
    typeof payload === 'object' &&
    payload !== null &&
    Array.isArray(payload.tiles) &&
    payload.tiles.every((tile: unknown) => typeof tile === 'string')
  ) {
    const result: DataTypeResult = {
      specificType: SPECIFIC_TYPES.TILE_JSON,
      genericType: SUPER_TYPES.JSON_LIKE,
    };
    return { success: true, value: result };
  }

  return { success: false };
};
