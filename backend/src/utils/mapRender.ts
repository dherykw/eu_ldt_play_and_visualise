// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */

import mbgl, {
  RequestResponse,
  ResourceKind,
} from '@maplibre/maplibre-gl-native';
import { getMapByIdService } from '@services/map.service.js';
import { IncomingMessage } from 'node:http';
import https from 'node:https';
import { DataLayerDataType } from '../types/dataLayer.types.js';
import {
  calculateZoomFromBounds,
  combineBoundaries,
  getData,
} from './mapExport.js';
import { MapResponse } from './maps.mapper.js';
import { mapLayerConfigToLayerProps, sortLayers } from './mapsLayers.js';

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

export async function renderMap(
  mapData: MapResponse,
  width: number,
  height: number,
  onlyLayers: string[] = []
): Promise<Buffer> {
  const options = {
    request: customMapRequest,
    ratio: 1,
  };

  const map = new mbgl.Map(options);
  try {
    const dataStyle = await getData(mapData.style_url, DataLayerDataType.BASE);

    const combineBoundary = combineBoundaries(mapData?.municipalities ?? []);
    const zoomLevel = calculateZoomFromBounds(
      mapData?.municipalities ?? [],
      width,
      height
    );

    const filteredLayers =
      onlyLayers.length > 0
        ? (mapData?.layers.filter((layer) =>
            onlyLayers.includes(layer?.configuration?.key)
          ) ?? [])
        : (mapData?.layers ?? []);

    const sortedLayers = sortLayers(filteredLayers);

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

    return buffer;
  } finally {
    map.release();
  }
}

export async function renderMapID(
  mapId: string,
  userId: string,
  width: number,
  height: number,
  onlyLayers: string[] = []
): Promise<Buffer> {
  const mapData = await getMapByIdService(mapId, userId);

  if (!mapData) {
    throw new Error('map not found');
  }

  return renderMap(mapData, width, height, onlyLayers);
}
