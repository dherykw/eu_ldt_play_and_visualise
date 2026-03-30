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

function isEpochMilliseconds(value: number): boolean {
  return value >= 1e12 && value < 1e13;
}

function isDateValue(value: string | number): boolean {
  if (value === null || value === undefined || String(value).trim() === '') {
    return false;
  }
  const numericValue = Number(value);
  if (!Number.isNaN(numericValue)) {
    // Accept Unix timestamps in milliseconds (13-digit numbers)
    return isEpochMilliseconds(numericValue);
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
