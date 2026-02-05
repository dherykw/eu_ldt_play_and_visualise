// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { DataItem } from '../pages/Plots/utils/shared';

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
