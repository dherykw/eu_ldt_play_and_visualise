// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { create } from 'xmlbuilder2';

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

        if (value === null || value === undefined) {
          return '';
        }

        const stringValue = String(value);

        if (
          stringValue.includes(',') ||
          stringValue.includes('"') ||
          stringValue.includes('\n')
        ) {
          return `"${stringValue.replace(/"/g, '""')}"`;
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
      if (value === null || value === undefined) {
        itemElement.ele(key).txt('');
      } else {
        itemElement.ele(key).txt(String(value));
      }
    });
  });

  return root.end({ prettyPrint: true });
}
