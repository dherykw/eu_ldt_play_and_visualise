// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { DataLayerDataType } from '../types/dataLayer.types.js';
import {
  ExportFormat,
  ExportImageFormat,
  PlotDataFileExport,
} from '../types/plots.type.js';
import { getAPIAuthInfo } from '../utils/dataLayerData/getAPIAuthInfo.js';
import { getUCSToken } from '../utils/dataLayerData/getUCSToken.js';

import {
  convertToCSV,
  convertToJSON,
  convertToXML,
} from '../utils/exportFormatters.js';
import {
  fetchDataLayerData,
  getDataFromAPI,
  getDataFromDB,
} from './dataLayerData.service.js';
import { listPlotByIdService } from './plot.service.js';
import { generateChartImage } from './plots/configuration/plotRenderer.js';

function getFormatInfo(format: ExportFormat) {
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

function sanitizeFileName(name: string): string {
  return name.replaceAll(/[^a-z0-9_-]/gi, '_').toLowerCase();
}

export async function exportPlotAsDataFileService(
  dataLayerId: string,
  plotId: string,
  format: ExportFormat
): Promise<PlotDataFileExport> {
  const plotInfo = await listPlotByIdService(dataLayerId, plotId);
  if (!plotInfo)
    throw new Error(
      `Plot with id ${plotId} not found in data layer ${dataLayerId}`
    );

  const { data, errors } = await fetchDataLayerData(
    dataLayerId,
    { getDataFromDB, getAPIAuthInfo, getDataFromAPI, getUCSToken },
    DataLayerDataType.PLOT
  );

  if (errors.length)
    throw new Error(`Error fetching data layer data: ${errors.join(', ')}`);
  if (!Array.isArray(data) || !data.length)
    throw new Error('No data available for this plot');

  const { mimeType, ext, convert } = getFormatInfo(format);
  const content = convert(data as Record<string, unknown>[]);

  return {
    data: content,
    mimeType,
    fileName: `plot-${sanitizeFileName(plotInfo.name)}-data.${ext}`,
  };
}

export async function exportPlotAsImageService(
  dataLayerId: string,
  plotId: string,
  format: ExportImageFormat
): Promise<Buffer> {
  const plot = await listPlotByIdService(dataLayerId, plotId);

  if (!plot) {
    throw new Error('Plot not found');
  }

  const { data, errors } = await fetchDataLayerData(
    dataLayerId,
    { getDataFromDB, getAPIAuthInfo, getDataFromAPI, getUCSToken },
    DataLayerDataType.PLOT
  );

  if (errors.length) {
    throw new Error(`Error fetching data layer data: ${errors.join(', ')}`);
  }

  const imageBuffer = await generateChartImage(plot, data, format);

  return imageBuffer;
}
