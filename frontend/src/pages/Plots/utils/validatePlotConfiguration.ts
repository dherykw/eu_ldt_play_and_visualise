// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ConfigurationModel, PlotType } from '../../../models/plots.model';
import {
  getDateProperties,
  getNonEmptyProperties,
  getNumericProperties,
} from '../../../utils/filterNumericProperties';
import { convertValuesToArray, DataItem } from './shared';

export interface ValidationResult {
  valid: boolean;
}

function columnExists(property: string, data: DataItem[]): boolean {
  if (!data.length) return false;
  return property in data[0];
}

function isColumnEmpty(property: string, data: DataItem[]): boolean {
  return !getNonEmptyProperties([property], data).length;
}

function isColumnNumeric(property: string, data: DataItem[]): boolean {
  return getNumericProperties([property], data).length > 0;
}

function isColumnDate(property: string, data: DataItem[]): boolean {
  return getDateProperties([property], data).length > 0;
}

function validateColumnBasics(column: string, data: DataItem[]): boolean {
  if (!columnExists(column, data)) return false;
  if (isColumnEmpty(column, data)) return false;
  return true;
}

function validateNumericColumn(column: string, data: DataItem[]): boolean {
  if (!validateColumnBasics(column, data)) return false;
  if (!isColumnNumeric(column, data)) return false;
  return true;
}

function validateBarDiagram(configuration: ConfigurationModel, data: DataItem[]): ValidationResult {
  const { categories } = configuration;
  const valuesArray = convertValuesToArray(configuration.values);

  if (!validateColumnBasics(categories, data)) return { valid: false };
  if (isColumnDate(categories, data)) return { valid: false };

  for (const valueCol of valuesArray) {
    if (!validateNumericColumn(valueCol, data)) return { valid: false };
  }

  return { valid: true };
}

function validatePieChart(configuration: ConfigurationModel, data: DataItem[]): ValidationResult {
  const { categories, values } = configuration;

  if (!validateColumnBasics(categories, data)) return { valid: false };
  if (isColumnDate(categories, data)) return { valid: false };
  if (!validateNumericColumn(values, data)) return { valid: false };

  return { valid: true };
}

function validateTimeSeries(configuration: ConfigurationModel, data: DataItem[]): ValidationResult {
  const { categories } = configuration;
  const valuesArray = convertValuesToArray(configuration.values);

  if (!validateColumnBasics(categories, data)) return { valid: false };
  if (!isColumnDate(categories, data)) return { valid: false };

  for (const valueCol of valuesArray) {
    if (!validateNumericColumn(valueCol, data)) return { valid: false };
  }

  return { valid: true };
}

function validateScatterplot(
  configuration: ConfigurationModel,
  data: DataItem[],
): ValidationResult {
  const { xAxis, yAxis } = configuration;

  if (!validateNumericColumn(xAxis, data)) return { valid: false };
  if (!validateNumericColumn(yAxis, data)) return { valid: false };

  return { valid: true };
}

function validateHistogram(configuration: ConfigurationModel, data: DataItem[]): ValidationResult {
  const { values, interval } = configuration;

  if (!validateNumericColumn(values, data)) return { valid: false };

  if (interval !== undefined && interval !== '') {
    const parsed = Number.parseInt(interval, 10);
    if (Number.isNaN(parsed) || parsed < 1 || parsed > 100) return { valid: false };
  }

  return { valid: true };
}

export default function validatePlotConfiguration(
  plotType: PlotType,
  configuration: ConfigurationModel,
  data: DataItem[],
): ValidationResult {
  if (!data || data.length === 0) {
    return { valid: true };
  }

  switch (plotType) {
    case 'BAR_DIAGRAM':
      return validateBarDiagram(configuration, data);
    case 'PIE_CHART':
      return validatePieChart(configuration, data);
    case 'TIME_SERIES_PLOT':
      return validateTimeSeries(configuration, data);
    case 'SCATTERPLOT':
      return validateScatterplot(configuration, data);
    case 'HISTOGRAM':
      return validateHistogram(configuration, data);
    default:
      return { valid: true };
  }
}
