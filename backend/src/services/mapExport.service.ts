import sharp from 'sharp';
import mbgl, {
  RequestResponse,
  ResourceKind,
} from '@maplibre/maplibre-gl-native';
import https from 'https';
import { IncomingMessage } from 'http';
import { Municipality } from '../utils/maps.mapper.js';
import { DataLayerDataType } from '../types/dataLayer.types.js';
import { getMapByIdService } from './map.service.js';
import {
  fetchDataLayerData,
  getAPIAuthInfo,
  getCsrfHandshake,
  getDataFromAPI,
  getDataFromDB,
} from './dataLayerData.service.js';
import { MapLayersPlots } from '../types/map.types.js';
import { ExportParams } from '../types/export.type.js';
import { mapLayerConfigToLayerProps, sortLayers } from '../utils/mapsLayers.js';

export interface Boundary {
  minLatitude: number;
  minLongitude: number;
  maxLatitude: number;
  maxLongitude: number;
}

function getLayers(layers: MapLayersPlots[]) {
  return layers.map((layer) => ({
    label: layer.configuration.name,
    color: layer.configuration.color,
  }));
}

function createLegendSvg(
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
        <text x="${textX}" y="${y + boxSize * 0.8}" font-family="Arial" font-size="12" fill="black">${item.label}</text>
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

async function getData(
  dataId: string,
  cookieHeader: string,
  type: DataLayerDataType
) {
  const { data } = await fetchDataLayerData(
    dataId,
    cookieHeader,
    {
      getDataFromDB,
      getAPIAuthInfo,
      getDataFromAPI,
      getCsrfHandshake,
    },
    type
  );
  return data;
}

export const DEFAULT_BOUNDARY = {
  minLatitude: 35,
  minLongitude: -24.5,
  maxLatitude: 71,
  maxLongitude: 40,
};

function getCombinedBoundary(municipalities: Municipality[]): Boundary {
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

function combineBoundaries(municipalities: Municipality[]) {
  const boundary = getCombinedBoundary(municipalities);

  return {
    latitude: (boundary.minLatitude + boundary.maxLatitude) / 2,
    longitude: (boundary.minLongitude + boundary.maxLongitude) / 2,
  };
}

function calculateZoomFromBounds(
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

function createSvgWrapper(
  imageBuffer: Buffer,
  width: number,
  height: number
): string {
  const base64Image = imageBuffer.toString('base64');

  const mimeType = 'image/png';

  const dataUri = `data:${mimeType};base64,${base64Image}`;
  const svgContent = `
<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">
  <image xlink:href="${dataUri}" width="${width}" height="${height}" x="0" y="0" />
</svg>
  `.trim();

  return svgContent;
}

type RequestCallback = (error?: Error, response?: RequestResponse) => void;

function handleResponseEnd(chunks: Buffer[], callback: RequestCallback) {
  const data = Buffer.concat(chunks);
  callback(undefined, { data });
}

function handleHttpRequest(
  response: IncomingMessage,
  reqUrl: string,
  callback: RequestCallback
) {
  if (
    response.statusCode &&
    (response.statusCode < 200 || response.statusCode >= 400)
  ) {
    const error = new Error(
      `Request to ${reqUrl} failed with status code ${response.statusCode}`
    );
    callback(error);
    return;
  }

  const chunks: Buffer[] = [];
  response.on('data', (chunk: Buffer) => chunks.push(chunk));
  response.on('end', () => handleResponseEnd(chunks, callback));
}

function customMapRequest(
  requestParams: { url: string; kind: ResourceKind },
  callback: RequestCallback
) {
  const requestOptions = {
    headers: {
      Accept: 'application/json, text/plain, */*',
    },
  };

  const request = https.get(requestParams.url, requestOptions, (response) =>
    handleHttpRequest(response, requestParams.url, callback)
  );

  request.on('error', (err) => {
    callback(err);
  });
}

export async function exportMapAsImage(
  mapId: string,
  userId: string,
  cookieHeader: string,
  exportData: ExportParams
): Promise<Buffer> {
  // eslint-disable-next-line no-async-promise-executor
  return new Promise(async (resolve, reject) => {
    const options = {
      request: customMapRequest,
      ratio: 1.0,
    };
    const { format, width, height, legend } = exportData;

    const map = new mbgl.Map(options);

    const mapData = await getMapByIdService(mapId, userId);

    if (!mapData) {
      throw new Error('map not found');
    }

    const dataStyle = await getData(
      mapData.style_url,
      cookieHeader,
      DataLayerDataType.BASE
    );

    const combineBoundary = combineBoundaries(mapData?.municipalities ?? []);
    const zoomLevel = calculateZoomFromBounds(
      mapData?.municipalities ?? [],
      width,
      height
    );
    const layers = getLayers(mapData?.layers ?? []);

    const sortedLayers = sortLayers(mapData?.layers);

    map.load(dataStyle);
    const addLayersSequentially = async () => {
      // eslint-disable-next-line no-restricted-syntax
      for (const layer of sortedLayers) {
        // eslint-disable-next-line no-await-in-loop
        const dataSource = await getData(
          layer.id,
          cookieHeader,
          DataLayerDataType.GEO
        );

        const config = mapLayerConfigToLayerProps(layer);

        map.addSource(layer.id, {
          type: 'geojson',
          data: dataSource,
        });
        map.addLayer(config.layer);
      }
    };
    addLayersSequentially();

    const renderOptions = {
      width,
      height,
      zoom: zoomLevel,
      center: [combineBoundary.longitude, combineBoundary.latitude] as [
        number,
        number,
      ],
    };

    map.render(renderOptions, async (err, buffer) => {
      map.release();
      if (err) {
        reject(err);
        return;
      }
      try {
        let imageProcessor = sharp(buffer, {
          raw: {
            width: renderOptions.width,
            height: renderOptions.height,
            channels: 4,
          },
        });

        if (legend) {
          const imageLegend = createLegendSvg(layers, width, height);
          const legendBuffer = await sharp(Buffer.from(imageLegend))
            .png()
            .toBuffer();
          imageProcessor = imageProcessor.composite([
            {
              input: legendBuffer,
              gravity: 'southeast',
            },
          ]);
        }

        let finalBuffer: Buffer;

        switch (format.toLowerCase()) {
          case 'png':
            finalBuffer = await imageProcessor.png().toBuffer();
            break;
          case 'jpeg':
            finalBuffer = await imageProcessor.jpeg({ quality: 90 }).toBuffer();
            break;
          case 'gif':
            finalBuffer = await imageProcessor.gif().toBuffer();
            break;
          case 'svg': {
            const pngBuffer = await imageProcessor.png().toBuffer();
            const svgString = createSvgWrapper(
              pngBuffer,
              renderOptions.width,
              renderOptions.height
            );
            finalBuffer = Buffer.from(svgString, 'utf-8');
            break;
          }
          default:
            reject(new Error(`Unsupported export format: ${format}`));
            return;
        }
        resolve(finalBuffer);
      } catch (error) {
        if (error instanceof Error) {
          reject(error);
        } else {
          reject(new Error(String(error)));
        }
      }
    });
  });
}
