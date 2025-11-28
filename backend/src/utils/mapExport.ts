// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 */
// eslint-disable-next-line prettier/prettier
import { fetchDataLayerData, getDataFromAPI, getDataFromDB } from '@services/dataLayerData.service.js';
import { DataLayerDataType } from '../types/dataLayer.types.js';
import { MapLayersPlots } from '../types/map.types.js';
import { getAPIAuthInfo } from './dataLayerData/getAPIAuthInfo.js';
import { getUCSToken } from './dataLayerData/getUCSToken.js';
import { Municipality } from './maps.mapper.js';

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
    .filter((layer) => layer.configuration.visibility === 'true')
    .map((layer) => ({
      label: layer.configuration.name,
      color: layer.configuration.color,
    }));
}

export async function getData(dataId: string, type: DataLayerDataType) {
  const { data } = await fetchDataLayerData(
    dataId,
    {
      getDataFromDB,
      getAPIAuthInfo,
      getDataFromAPI,
      getUCSToken,
    },
    type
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

  let svgContent = '';
  let currentXOffset = padding;
  columns.forEach((column) => {
    column.forEach((item, index) => {
      const y = padding + index * itemHeight;
      const textX = currentXOffset + boxSize + textLeftMargin;
      svgContent += `
        <rect x="${currentXOffset}" y="${y}" width="${boxSize}" height="${boxSize}" fill="${item.color}" />
        <text x="${textX}" y="${y + boxSize * 0.8}" font-family="Liberation Sans" font-size="12" fill="black">${item.label}</text>
      `;
    });

    const longestLabelInColumn = Math.max(
      ...column.map((item) => item.label.length)
    );
    const textWidth = longestLabelInColumn * charWidthMultiplier;
    currentXOffset += boxSize + textLeftMargin + textWidth + columnGap;
  });

  return `<svg width="${finalWidth}" height="${finalHeight}" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="${finalWidth}" height="${finalHeight}" fill="rgba(255, 255, 255, 0.85)" stroke="black" stroke-width="1" />
      ${svgContent}
    </svg>`;
}
