// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import {
  AtomicAnalyzer,
  AnalysisResult,
  SPECIFIC_TYPES,
  SUPER_TYPES,
} from '../../types.js';

function isSingleNgsiLdEntity(
  entity: Readonly<Record<string, unknown>>
): boolean {
  if (typeof entity !== 'object' || entity === null || Array.isArray(entity)) {
    return false;
  }

  if (
    entity['@context'] === undefined ||
    entity.id === undefined ||
    entity.type === undefined
  ) {
    return false;
  }

  const hasAtLeastOneValidNgsiLdAttribute = Object.keys(entity).some((key) => {
    if (['@context', 'id', 'type'].includes(key)) {
      return false;
    }

    const prop = entity[key];
    return (
      typeof prop === 'object' &&
      prop !== null &&
      !Array.isArray(prop) &&
      (prop as Record<string, unknown>).type !== undefined &&
      (prop as Record<string, unknown>).value !== undefined
    );
  });

  const hasOnlyCoreFields = Object.keys(entity).every((key) =>
    ['@context', 'id', 'type'].includes(key)
  );

  if (!hasAtLeastOneValidNgsiLdAttribute && !hasOnlyCoreFields) {
    return false;
  }
  return true;
}

export const analyzeNgsiLd: AtomicAnalyzer<unknown> = (
  payload: unknown
): AnalysisResult => {
  if (Array.isArray(payload)) {
    if (payload.length === 0) {
      return { success: false };
    }
    const allItemsAreNgsiLd = payload.every((item) =>
      isSingleNgsiLdEntity(item as Readonly<Record<string, unknown>>)
    );

    if (allItemsAreNgsiLd) {
      return {
        success: true,
        value: {
          specificType: SPECIFIC_TYPES.NGSI_LD,
          genericType: SUPER_TYPES.JSON_LIKE,
        },
      };
    }
    return { success: false };
  }
  if (typeof payload === 'object' && payload !== null) {
    if (isSingleNgsiLdEntity(payload as Readonly<Record<string, unknown>>)) {
      return {
        success: true,
        value: {
          specificType: SPECIFIC_TYPES.NGSI_LD,
          genericType: SUPER_TYPES.JSON_LIKE,
        },
      };
    }
  }

  return { success: false };
};
