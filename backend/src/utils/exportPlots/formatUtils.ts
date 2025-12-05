// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ExportFormat } from '../../types/plots.type.js';
import {
  convertToCSV,
  convertToJSON,
  convertToXML,
} from '../exportFormatters.js';

export function getFormatInfo(format: ExportFormat) {
  switch (format) {
    case ExportFormat.CSV:
      return {
        mimeType: 'text/csv; charset=utf-8',
        ext: 'csv',
        convert: convertToCSV,
      };
    case ExportFormat.JSON:
      return {
        mimeType: 'application/json; charset=utf-8',
        ext: 'json',
        convert: convertToJSON,
      };
    case ExportFormat.XML:
      return {
        mimeType: 'application/xml; charset=utf-8',
        ext: 'xml',
        convert: convertToXML,
      };
    default:
      throw new Error(`Unsupported export format: ${format}`);
  }
}

export function sanitizeFileName(name: string): string {
  return name.replaceAll(/[^a-z0-9_-]/gi, '_').toLowerCase();
}
