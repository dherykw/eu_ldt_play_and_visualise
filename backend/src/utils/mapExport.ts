// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import {
  fetchDataLayerData,
  getDataFromAPI,
  getDataFromDB,
} from '@services/dataLayerData.service.js';
import { DataLayerDataType } from '../types/dataLayer.types.js';
import { MapLayersPlots } from '../types/map.types.js';
import { getAPIAuthInfo } from './dataLayerData/getAPIAuthInfo.js';
import { getUCSToken } from './dataLayerData/getUCSToken.js';
import { Municipality } from './maps.mapper.js';
import { getLegendSVG } from './getLegendSVG.js';
import { ExportParams } from '../types/export.type.js';
import { validate as isValidUUID } from 'uuid';

export interface Boundary {
  minLatitude: number;
  minLongitude: number;
  maxLatitude: number;
  maxLongitude: number;
}

export const DEFAULT_BOUNDARY = {
  minLatitude: 35,
  minLongitude: -24.5,
  maxLatitude: 71,
  maxLongitude: 40,
};

export function getCombinedBoundary(municipalities: Municipality[]): Boundary {
  if (!municipalities || municipalities.length === 0) {
    return DEFAULT_BOUNDARY;
  }

  const boundaries = municipalities.map(
    (municipality) => municipality.geographicalBoundary
  );

  return boundaries.reduce(
    (acc, current) => ({
      minLatitude: Math.min(acc.minLatitude, current.minLatitude),
      minLongitude: Math.min(acc.minLongitude, current.minLongitude),
      maxLatitude: Math.max(acc.maxLatitude, current.maxLatitude),
      maxLongitude: Math.max(acc.maxLongitude, current.maxLongitude),
    }),
    boundaries[0]
  );
}

export function combineBoundaries(municipalities: Municipality[]) {
  const boundary = getCombinedBoundary(municipalities);

  return {
    latitude: (boundary.minLatitude + boundary.maxLatitude) / 2,
    longitude: (boundary.minLongitude + boundary.maxLongitude) / 2,
  };
}

export function calculateZoomFromBounds(
  municipalities: Municipality[],
  mapWidth: number,
  mapHeight: number,
  padding = 20
): number {
  const boundary = getCombinedBoundary(municipalities);
  const { minLatitude, minLongitude, maxLatitude, maxLongitude } = boundary;
  const TILE_SIZE = 512;

  function latToY(lat: number): number {
    const sin = Math.sin((lat * Math.PI) / 180);
    const y = 0.5 - (0.25 * Math.log((1 + sin) / (1 - sin))) / Math.PI;
    return y * TILE_SIZE;
  }

  function lonToX(lon: number): number {
    const x = lon / 360 + 0.5;
    return x * TILE_SIZE;
  }

  if (maxLatitude === minLatitude || maxLongitude === minLongitude) {
    return 15;
  }
  const effectiveWidth = mapWidth - padding * 2;
  const effectiveHeight = mapHeight - padding * 2;

  const worldWidth = Math.abs(lonToX(maxLongitude) - lonToX(minLongitude));
  const worldHeight = Math.abs(latToY(maxLatitude) - latToY(minLatitude));

  const zoomX = Math.log2(effectiveWidth / worldWidth);
  const zoomY = Math.log2(effectiveHeight / worldHeight);

  return Math.min(zoomX, zoomY);
}

export function getLayers(layers: MapLayersPlots[]) {
  return layers
    .filter((layer) => Boolean(layer.configuration.visibility) === true)
    .map((layer) => ({
      label: layer.configuration.name,
      color: layer.configuration.color,
    }));
}

export async function getData(dataId: string, type: DataLayerDataType, bid?: string) {
  const { data } = await fetchDataLayerData(
    dataId,
    {
      getDataFromDB,
      getAPIAuthInfo,
      getDataFromAPI,
      getUCSToken,
    },
    type,
    bid
  );
  return data;
}

export function createSvgWrapper(
  imageBuffer: Buffer,
  width: number,
  height: number
): string {
  const base64Image = imageBuffer.toString('base64');

  const mimeType = 'image/png';

  const dataUri = `data:${mimeType};base64,${base64Image}`;
  const svgContent = `
    <svg
      width="${width}"
      height="${height}"
      viewBox="0 0 ${width} ${height}"
      xmlns="http://www.w3.org/2000/svg"
      xmlns:xlink="http://www.w3.org/1999/xlink">
      <image xlink:href="${dataUri}" width="${width}" height="${height}" x="0" y="0" />
    </svg>
  `.trim();

  return svgContent;
}

export function createLegend(
  items: { label: string; color: string }[],
  maxWidth: number,
  maxHeight: number
): string {
  if (items.length === 0) {
    return '';
  }

  const itemHeight = 25;
  const padding = 10;
  const boxSize = 15;
  const textLeftMargin = 10;
  const columnGap = 15;
  const charWidthMultiplier = 7.5;

  const columns: { label: string; color: string }[][] = [];
  let finalWidth = 0;
  let finalHeight = 0;

  const singleColumnHeight = items.length * itemHeight + padding * 2;

  if (singleColumnHeight <= maxHeight) {
    columns.push(items);
    const longestLabelLength = Math.max(
      ...items.map((item) => item.label.length)
    );
    const estimatedTextWidth = longestLabelLength * charWidthMultiplier;
    finalWidth =
      padding + boxSize + textLeftMargin + estimatedTextWidth + padding;
    finalHeight = singleColumnHeight;
  } else {
    const itemsPerColumn = Math.floor((maxHeight - padding * 2) / itemHeight);
    let currentXOffset = padding;
    let totalWidth = 0;

    for (let i = 0; i < items.length; i += itemsPerColumn) {
      const columnItems = items.slice(i, i + itemsPerColumn);
      columns.push(columnItems);

      const longestLabelInColumn = Math.max(
        ...columnItems.map((item) => item.label.length)
      );
      const textWidth = longestLabelInColumn * charWidthMultiplier;
      const columnWidth = boxSize + textLeftMargin + textWidth;

      if (currentXOffset + columnWidth + padding > maxWidth) {
        columns.pop();
        break;
      }

      totalWidth = currentXOffset + columnWidth;
      currentXOffset += columnWidth + columnGap;
    }

    finalWidth = totalWidth + padding;
    finalHeight = itemsPerColumn * itemHeight + padding * 2;
  }

  const legendSVG = getLegendSVG(
    columns,
    { width: finalWidth, height: finalHeight },
    {
      itemHeight,
      padding,
      boxSize,
      textLeftMargin,
      columnGap,
      charWidthMultiplier,
    }
  );
  return legendSVG;
}

const VALID_EXPORT_FORMATS = ['png', 'jpeg', 'svg', 'gif'] as const;
const MAX_EXPORT_DIMENSION = 4096;

function isValidDimension(value: unknown, maxDimension: number): boolean {
  return typeof value === 'number' && value > 0 && value <= maxDimension;
}

function isInArray<T>(value: unknown, array: readonly T[]): value is T {
  return array.includes(value as T);
}

function isValidLayerIdentifier(layer: unknown): boolean {
  if (typeof layer !== 'string') {
    return false;
  }

  if (isValidUUID(layer)) {
    return true;
  }

  const parts = layer.split('::');
  if (parts.length === 2) {
    return isValidUUID(parts[0]) && isValidUUID(parts[1]);
  }

  return false;
}

export function validateExportData(data: string): ExportParams | false {
  let parsedData;

  try {
    parsedData = JSON.parse(data) as Record<string, unknown>;
  } catch {
    return false;
  }

  if (typeof parsedData !== 'object' || parsedData === null) {
    return false;
  }

  const hasValidFormat = isInArray(parsedData.format, VALID_EXPORT_FORMATS);
  const hasValidDimensions =
    isValidDimension(parsedData.width, MAX_EXPORT_DIMENSION) &&
    isValidDimension(parsedData.height, MAX_EXPORT_DIMENSION);
  const hasValidLegend = typeof parsedData.legend === 'boolean';
  const hasValidLayers =
    Array.isArray(parsedData.layers) &&
    parsedData.layers.every((layer) => isValidLayerIdentifier(layer));

  if (
    !hasValidFormat ||
    !hasValidDimensions ||
    !hasValidLegend ||
    !hasValidLayers
  ) {
    return false;
  }

  return {
    format: parsedData.format,
    width: parsedData.width,
    height: parsedData.height,
    legend: parsedData.legend,
    layers: parsedData.layers,
  } as ExportParams;
}
