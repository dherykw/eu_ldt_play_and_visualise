// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { DataItem } from '../pages/Plots/utils/shared';

export function getNonEmptyProperties(properties: string[], data?: DataItem[] | null): string[] {
  if (!data || data.length === 0) {
    return properties;
  }

  return properties.filter((property) => {
    return data.some((item) => {
      const value = item[property];
      return value !== null && value !== undefined && String(value).trim() !== '';
    });
  });
}

export function getNumericProperties(properties: string[], data?: DataItem[] | null): string[] {
  if (!data || data.length === 0) {
    return properties;
  }

  return properties.filter((property) => {
    return data.some((item) => {
      const value = item[property];
      if (value === null || value === undefined) {
        return false;
      }
      return !Number.isNaN(Number(value)) && value !== '';
    });
  });
}

function isDateValue(value: string | number): boolean {
  if (value === null || value === undefined || String(value).trim() === '') {
    return false;
  }
  // Pure numeric values are not dates (e.g. "2024" is a number, not a date)
  if (!Number.isNaN(Number(value))) {
    return false;
  }
  const date = new Date(String(value));
  return !Number.isNaN(date.getTime());
}

export function getDateProperties(properties: string[], data?: DataItem[] | null): string[] {
  if (!data || data.length === 0) {
    return [];
  }

  return properties.filter((property) => {
    const nonEmptyValues = data
      .map((item) => item[property])
      .filter((v) => v !== null && v !== undefined && String(v).trim() !== '');

    if (nonEmptyValues.length === 0) {
      return false;
    }

    const dateCount = nonEmptyValues.filter((v) => isDateValue(v)).length;
    // Consider it a date column if the majority of non-empty values are dates
    return dateCount / nonEmptyValues.length > 0.5;
  });
}

export function getNonDateNonEmptyProperties(
  properties: string[],
  data?: DataItem[] | null,
): string[] {
  const nonEmpty = getNonEmptyProperties(properties, data);
  const dateProps = getDateProperties(properties, data);
  return nonEmpty.filter((prop) => !dateProps.includes(prop));
}
