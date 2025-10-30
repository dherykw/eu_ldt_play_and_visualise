// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
export function extractPrimitiveValues(obj: any): string[] {
  const values: string[] = [];

  function recurse(current: any) {
    if (current == null) return;

    if (
      typeof current === 'string' ||
      typeof current === 'number' ||
      typeof current === 'boolean'
    ) {
      values.push(String(current));
    } else if (current instanceof Date) {
      values.push(current.toISOString());
    } else if (Array.isArray(current)) {
      current.forEach((item) => recurse(item));
    } else if (typeof current === 'object') {
      Object.keys(current).forEach((item) => recurse(current[item]));
    }
  }

  recurse(obj);
  return values;
}
