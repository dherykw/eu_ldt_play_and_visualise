// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import sharp from 'sharp';
import mbgl, {
  RequestResponse,
  ResourceKind,
} from '@maplibre/maplibre-gl-native';
import https from 'node:https';
import { IncomingMessage } from 'node:http';
import { getAPIAuthInfo } from '../utils/dataLayerData/getAPIAuthInfo.js';
import { getUCSToken } from '../utils/dataLayerData/getUCSToken.js';
import {
  calculateZoomFromBounds,
  combineBoundaries,
  createLegend,
  createSvgWrapper,
} from '../utils/mapExport.js';
import { GeoJSONFeatureCollection } from '../utils/apiResponseTransformer/commonGeoJsonUtils.js';
import { DataLayerDataType } from '../types/dataLayer.types.js';
import { getMapByIdService } from './map.service.js';
import {
  fetchDataLayerData,
  getDataFromAPI,
  getDataFromDB,
} from './dataLayerData.service.js';
import { MapLayersPlots } from '../types/map.types.js';
import { ExportParams } from '../types/export.type.js';
import { mapLayerConfigToLayerProps, sortLayers } from '../utils/mapsLayers.js';

function getLayers(layers: MapLayersPlots[]) {
  return layers
    .filter((layer) => layer.configuration.visibility === 'true')
    .map((layer) => ({
      label: layer.configuration.name,
      color: layer.configuration.color,
    }));
}

async function getData(dataId: string, type: DataLayerDataType) {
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

export function customMapRequest(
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
  exportData: ExportParams
): Promise<Buffer> {
  const options = {
    request: customMapRequest,
    ratio: 1,
  };
  const { format, width, height, legend } = exportData;

  const map = new mbgl.Map(options);

  try {
    const mapData = await getMapByIdService(mapId, userId);

    if (!mapData) {
      throw new Error('map not found');
    }

    const dataStyle = await getData(mapData.style_url, DataLayerDataType.BASE);

    const combineBoundary = combineBoundaries(mapData?.municipalities ?? []);
    const zoomLevel = calculateZoomFromBounds(
      mapData?.municipalities ?? [],
      width,
      height
    );
    const layers = getLayers(mapData?.layers ?? []);

    const sortedLayers = sortLayers(mapData?.layers);

    const uniqueLayersMap = new Map(
      sortedLayers.map((layer) => [layer.id, layer])
    );

    const uniqueLayers = [...uniqueLayersMap.values()];

    map.load(dataStyle);
    // eslint-disable-next-line no-restricted-syntax
    for (const layer of uniqueLayers) {
      // eslint-disable-next-line no-await-in-loop
      const dataSource = await getData(layer.id, DataLayerDataType.GEO);

      map.addSource(layer.id, {
        type: 'geojson',
        data: dataSource,
      });
    }

    sortedLayers.forEach((layer) => {
      const config = mapLayerConfigToLayerProps(layer);
      map.addLayer(config.layer);
    });

    const renderOptions = {
      width,
      height,
      zoom: zoomLevel,
      center: [combineBoundary.longitude, combineBoundary.latitude] as [
        number,
        number,
      ],
    };

    const buffer = await new Promise<Buffer>((resolve, reject) => {
      map.render(renderOptions, (err, buf) => {
        if (err) {
          return reject(err);
        }
        if (buf) {
          const nodeBuffer = Buffer.from(buf.buffer);
          return resolve(nodeBuffer);
        }
        return reject(new Error('Render resulted in an empty buffer.'));
      });
    });

    let imageProcessor = sharp(buffer, {
      raw: { width, height, channels: 4 },
    });

    if (legend) {
      const imageLegend = createLegend(layers, width, height);
      const legendBuffer = await sharp(Buffer.from(imageLegend))
        .png()
        .toBuffer();
      imageProcessor = imageProcessor.composite([
        { input: legendBuffer, gravity: 'southeast' },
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
        finalBuffer = await imageProcessor.png().toBuffer();
        break;
    }
    return finalBuffer;
  } finally {
    map.release();
  }
}

export async function exportMapAsData(
  mapId: string,
  userId: string
): Promise<GeoJSONFeatureCollection> {
  const mapData = await getMapByIdService(mapId, userId);

  if (!mapData) {
    throw new Error('map not found');
  }

  const sortedLayers = sortLayers(mapData?.layers);

  const uniqueLayersMap = new Map(
    sortedLayers.map((layer) => [layer.id, layer])
  );

  const uniqueLayers = [...uniqueLayersMap.values()];

  const allFeatureCollections: GeoJSONFeatureCollection[] = [];

  // eslint-disable-next-line no-restricted-syntax
  for (const layer of uniqueLayers) {
    // eslint-disable-next-line no-await-in-loop
    const dataSource = await getData(layer.id, DataLayerDataType.GEO);

    allFeatureCollections.push(dataSource as GeoJSONFeatureCollection);
  }

  const combinedFeatures = allFeatureCollections.flatMap(
    (featureCollection) => featureCollection.features
  );

  const geojsonFeatureCollection: GeoJSONFeatureCollection = {
    type: 'FeatureCollection',
    features: combinedFeatures,
  };

  return geojsonFeatureCollection;
}
