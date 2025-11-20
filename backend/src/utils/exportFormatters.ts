// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { create } from 'xmlbuilder2';

function valueToString(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return String(value);
  }

  if (Array.isArray(value)) {
    try {
      return JSON.stringify(value);
    } catch {
      return '';
    }
  }

  if (typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      return '';
    }
  }

  return '';
}

function valueToXMLString(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return String(value);
  }

  if (Array.isArray(value)) {
    return value.map((item) => valueToXMLString(item)).join(', ');
  }

  if (typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      return '';
    }
  }

  return '';
}

export function convertToJSON(data: Record<string, unknown>[]): string {
  return JSON.stringify(data, null, 2);
}

export function convertToCSV(data: Record<string, unknown>[]): string {
  if (data.length === 0) {
    return '';
  }

  const headers = Object.keys(data[0]);
  const headerRow = headers.join(',');

  const rows = data.map((item) => {
    return headers
      .map((header) => {
        const value = item[header];
        let stringValue = valueToString(value);

        if (stringValue === '') {
          return '';
        }

        const dangerousStarters = ['=', '+', '-', '@', '\t', '\r'];
        if (
          dangerousStarters.some((starter) => stringValue.startsWith(starter))
        ) {
          stringValue = `'${stringValue}`;
        }

        if (
          stringValue.includes(',') ||
          stringValue.includes('"') ||
          stringValue.includes('\n')
        ) {
          return `"${stringValue.replaceAll('"', '""')}"`;
        }

        return stringValue;
      })
      .join(',');
  });

  return [headerRow, ...rows].join('\n');
}

export function convertToXML(data: Record<string, unknown>[]): string {
  const root = create({ version: '1.0', encoding: 'UTF-8' }).ele('plotData');

  data.forEach((item) => {
    const itemElement = root.ele('item');

    Object.entries(item).forEach(([key, value]) => {
      const stringValue = valueToXMLString(value);
      itemElement.ele(key).txt(stringValue);
    });
  });

  return root.end({ prettyPrint: true });
}
