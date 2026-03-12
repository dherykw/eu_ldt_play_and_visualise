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
  getFormatInfo,
  sanitizeFileName,
} from '../utils/exportPlots/formatUtils.js';

import {
  fetchDataLayerData,
  getDataFromAPI,
  getDataFromDB,
} from './dataLayerData.service.js';
import { listPlotByIdService } from './plot.service.js';
import { generateChartImage } from './plots/configuration/plotRenderer.js';

async function loadPlotAndData(dataLayerId: string, plotId: string) {
  const plot = await listPlotByIdService(dataLayerId, plotId);
  if (!plot) {
    throw new Error(
      `Plot with id ${plotId} not found in data layer ${dataLayerId}`
    );
  }

  const { data, errors } = await fetchDataLayerData(
    dataLayerId,
    { getDataFromDB, getAPIAuthInfo, getDataFromAPI, getUCSToken },
    DataLayerDataType.PLOT
  );

  if (errors.length) {
    throw new Error(`Error fetching data layer data: ${errors.join(', ')}`);
  }

  if (!Array.isArray(data) || !data.length) {
    throw new Error('No data available for this plot');
  }

  return { plot, data: data as Record<string, unknown>[] };
}

function filterDataByPlotConfiguration(
  data: Record<string, unknown>[],
  configuration: any
): Record<string, unknown>[] {
  const columnsToKeep = new Set<string>();

  if (Array.isArray(configuration.values)) {
    configuration.values.forEach((value: string) => columnsToKeep.add(value));
  } else if (typeof configuration.values === 'string') {
    columnsToKeep.add(configuration.values);
  }

  if (typeof configuration.categories === 'string') {
    columnsToKeep.add(configuration.categories);
  }

  if (typeof configuration.xAxis === 'string') {
    columnsToKeep.add(configuration.xAxis);
  }
  if (typeof configuration.yAxis === 'string') {
    columnsToKeep.add(configuration.yAxis);
  }

  if (columnsToKeep.size === 0) {
    return data;
  }

  return data.map((item) => {
    const filteredItem: Record<string, unknown> = {};
    columnsToKeep.forEach((column) => {
      if (column in item) {
        filteredItem[column] = item[column];
      }
    });
    return filteredItem;
  });
}

export async function exportPlotAsDataFileService(
  dataLayerId: string,
  plotId: string,
  format: ExportFormat
): Promise<PlotDataFileExport> {
  const { plot, data } = await loadPlotAndData(dataLayerId, plotId);

  const filteredData = filterDataByPlotConfiguration(data, plot.configuration);

  const { mimeType, ext, convert } = getFormatInfo(format);
  const content = convert(filteredData);

  return {
    data: content,
    mimeType,
    fileName: `plot-${sanitizeFileName(plot.name)}-data.${ext}`,
  };
}

export async function exportPlotAsImageService(
  dataLayerId: string,
  plotId: string,
  format: ExportImageFormat,
  width?: number,
  height?: number
): Promise<Buffer> {
  const { plot, data } = await loadPlotAndData(dataLayerId, plotId);

  const imageBuffer = await generateChartImage(
    plot,
    data,
    format,
    width,
    height
  );

  return imageBuffer;
}
