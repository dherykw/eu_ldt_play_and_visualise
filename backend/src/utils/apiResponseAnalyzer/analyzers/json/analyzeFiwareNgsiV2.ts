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

export const analyzeFiwareNgsiV2: AtomicAnalyzer<
  | Readonly<Record<string, unknown>>
  | ReadonlyArray<Readonly<Record<string, unknown>>>
> = (
  payload:
    | Readonly<Record<string, unknown>>
    | ReadonlyArray<Readonly<Record<string, unknown>>>
): AnalysisResult => {
  const isNgsiV2Entity = (
    entity: Readonly<Record<string, unknown>>
  ): boolean => {
    return (
      typeof entity === 'object' &&
      entity !== null &&
      typeof entity.id === 'string' &&
      typeof entity.type === 'string' &&
      entity['@context'] === undefined &&
      Object.keys(entity).some((key) => {
        if (key === 'id' || key === 'type' || key === '@context') return false;
        const attribute = entity[key];
        // Check for normalized format (object with 'value' property)
        const isNormalizedAttribute =
          typeof attribute === 'object' &&
          attribute !== null &&
          !Array.isArray(attribute) &&
          (attribute as Record<string, unknown>).value !== undefined;

        // Check for key-values format (primitive value)
        const isKeyValuesAttribute =
          typeof attribute === 'string' ||
          typeof attribute === 'number' ||
          typeof attribute === 'boolean';

        return isNormalizedAttribute || isKeyValuesAttribute;
      })
    );
  };

  if (Array.isArray(payload)) {
    if (payload.length > 0 && payload.every(isNgsiV2Entity)) {
      const result: DataTypeResult = {
        specificType: SPECIFIC_TYPES.FIWARE_NGSI_V2,
        genericType: SUPER_TYPES.JSON_LIKE,
      };
      return { success: true, value: result };
    }
  } else if (
    typeof payload === 'object' &&
    payload !== null &&
    !Array.isArray(payload) &&
    isNgsiV2Entity(payload as Readonly<Record<string, unknown>>)
  ) {
    const result: DataTypeResult = {
      specificType: SPECIFIC_TYPES.FIWARE_NGSI_V2,
      genericType: SUPER_TYPES.JSON_LIKE,
    };
    return { success: true, value: result };
  }

  return { success: false };
};
