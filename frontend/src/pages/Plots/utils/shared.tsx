// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ConfigurationModel } from '../../../models/plots.model';

export enum PlotType {
  BAR_DIAGRAM = 'BAR_DIAGRAM',
  PIE_CHART = 'PIE_CHART',
  HISTOGRAM = 'HISTOGRAM',
  SCATTERPLOT = 'SCATTERPLOT',
  TIME_SERIES_PLOT = 'TIME_SERIES_PLOT',
}

export interface PlotConfig {
  key: string;
  name: string;
  visibility: boolean;
  dataLayerId: string;
  hasBatch?: string;
}

export interface MapPlot {
  id: string;
  configuration: PlotConfig;
  rhfId?: string;
}

export interface DataItem {
  [key: string]: string | number;
}

export const DEFAULT_COLORS = [
  'rgba(54, 162, 235, 0.7)',
  'rgba(255, 99, 132, 0.7)',
  'rgba(255, 206, 86, 0.7)',
  'rgba(75, 192, 192, 0.7)',
  'rgba(153, 102, 255, 0.7)',
  'rgba(255, 159, 64, 0.7)',
];

export function isConfigurationComplete(
  plotType: PlotType,
  configuration: Record<string, unknown>,
): boolean {
  const values = convertValuesToArray(configuration.values);

  switch (plotType) {
    case PlotType.BAR_DIAGRAM:
    case PlotType.PIE_CHART:
    case PlotType.TIME_SERIES_PLOT:
      return !!configuration.categories && values.length > 0;
    case PlotType.HISTOGRAM:
      return !!configuration.values;
    case PlotType.SCATTERPLOT:
      return !!configuration.xAxis && !!configuration.yAxis;
    default:
      return false;
  }
}

export const normalizeConfiguration = (
  config: ConfigurationModel | undefined,
): ConfigurationModel => {
  const normalized = { ...config };
  if (Array.isArray(normalized.values)) {
    normalized.values = normalized.values[0] ?? '';
  }
  return normalized;
};

export function convertValuesToArray(values: unknown): string[] {
  let result: string[] = [];

  // If it's already an array, return it directly
  if (Array.isArray(values)) {
    return values;
  }

  // If it's not a string or is empty, return empty array
  if (!values || typeof values !== 'string' || values.trim() === '') {
    return result;
  }

  try {
    const valuesArray = JSON.parse(values);
    result = Array.isArray(valuesArray) ? valuesArray : [];
  } catch {
    const trimmed = values.trim();

    if (!trimmed.startsWith('[') && !trimmed.startsWith('"')) {
      result = [trimmed];
    } else {
      result = [];
    }
  }

  return result;
}
