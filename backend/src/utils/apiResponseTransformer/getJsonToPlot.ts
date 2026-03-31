// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { flattenObject } from './commonGeoJsonUtils.js';

const transformColumnarJsonToRowOriented = (
  columnarData: Record<string, unknown[]>
): Record<string, unknown>[] => {
  const keys = Object.keys(columnarData);
  
  const numRows = columnarData[keys[0]]?.length ?? 0;

  return Array.from({ length: numRows }).map((_, i) => {
    const row: Record<string, unknown> = {};
    keys.forEach((key) => {
      row[key] = columnarData[key][i];
    });
    return row;
  });
};

export const getJsonToPlot = (
  jsonData: unknown
): { data: unknown; errors: string[]; properties: string[] } => {
  if (typeof jsonData !== 'object' || jsonData === null) {
    return {
      data: null,
      errors: ['Invalid JSON data: Expected an array or an object'],
      properties: [],
    };
  }

  if (Array.isArray(jsonData)) {
    const flattenedData = jsonData.map((item) => 
      typeof item === 'object' && item !== null ? flattenObject(item) : item
    );
    const firstElement = flattenedData[0];
    const properties =
      firstElement && typeof firstElement === 'object'
        ? Object.keys(firstElement)
        : [];
    return { data: flattenedData, errors: [], properties };
  }

  const values = Object.values(jsonData);
  const isColumnar = values.length > 0 && values.every(Array.isArray);

  if (!isColumnar) {
    return {
      data: jsonData,
      errors: [
        'Invalid JSON object: Expected columnar format or an array of objects.',
      ],
      properties: [],
    };
  }

  const data = transformColumnarJsonToRowOriented(
    jsonData as Record<string, unknown[]>
  );
  const flattenedData = data.map((item) => flattenObject(item));
  const firstElement = flattenedData[0];
  const properties = firstElement ? Object.keys(firstElement) : [];

  return { data: flattenedData, errors: [], properties };
};
