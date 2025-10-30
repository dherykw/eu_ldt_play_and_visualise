// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { GeoJsonFeatureCollection } from './extractGeoJsonProperties.js';

export function getGeoJsonToPlot(geojson: GeoJsonFeatureCollection): {
  data: unknown;
  errors: string[];
} {
  const errors: string[] = [];

  if (
    !geojson ||
    typeof geojson !== 'object' ||
    geojson.type !== 'FeatureCollection' ||
    !Array.isArray(geojson.features)
  ) {
    errors.push('Invalid GeoJSON data');
    return { data: null, errors };
  }

  const data = geojson.features
    .map((feature) => feature.properties || null)
    .filter((item) => item !== null);

  return { data, errors };
}
