// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 */
import mbgl, {
  RequestResponse,
  ResourceKind,
} from '@maplibre/maplibre-gl-native';
import { IncomingMessage } from 'node:http';
import https from 'node:https';
import { sortLayers, mapLayerConfigToLayerProps, getSourceKey } from '@ldt-pv/shared';
import { DataLayerDataType } from '../types/dataLayer.types.js';
import { getProcessedMapSource } from './getProcessedMapSource.js';
import {
  calculateZoomFromBounds,
  combineBoundaries,
  getData,
} from './mapExport.js';
import { MapResponse } from './maps.mapper.js';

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

export const BLANK_STYLE = {
  version: 8,
  sources: {},
  layers: [
    {
      id: 'background',
      type: 'background',
      paint: { 'background-color': '#f0f0f0' },
    },
  ],
};

export async function loadBaseStyle(styleUrl: string): Promise<object> {
  try {
    const result = await getData(styleUrl, DataLayerDataType.BASE);
    if (result && typeof result === 'object') {
      return result;
    }
    return BLANK_STYLE;
  } catch {
    return BLANK_STYLE;
  }
}

export async function renderMap(
  mapData: Omit<MapResponse, 'owner'>,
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
    const dataStyle = await loadBaseStyle(mapData.style_url);

    const combineBoundary = combineBoundaries(mapData?.municipalities ?? []);
    const zoomLevel = calculateZoomFromBounds(
      mapData?.municipalities ?? [],
      width,
      height
    );

    const filteredLayers =
      onlyLayers.length > 0
        ? (mapData?.layers.filter(
            (layer) => layer?.layerId && onlyLayers.includes(layer.layerId)
          ) ?? [])
        : (mapData?.layers ?? []);

    const topologicalOrder = sortLayers(filteredLayers);
    const sortedLayers = [...topologicalOrder].reverse();

    const uniqueLayersMap = new Map(
      sortedLayers.map((layer) => [getSourceKey(layer), layer])
    );

    const uniqueLayers = [...uniqueLayersMap.values()];

    map.load(dataStyle);

    for (const layer of uniqueLayers) {
      const batchExecutionId = layer.configuration?.batchExecutionId ?? undefined;
      const rawDataSource = await getData(layer.id, DataLayerDataType.GEO, batchExecutionId);
      const dataSource = getProcessedMapSource(
        layer,
        rawDataSource,
        sortedLayers
      );
      const sourceKey = getSourceKey(layer);
      map.addSource(sourceKey, {
        type: 'geojson',
        data: dataSource ?? { type: 'FeatureCollection', features: [] },
      });
    }

    sortedLayers.forEach((layer) => {
      const sourceKey = getSourceKey(layer);
      const config = mapLayerConfigToLayerProps(layer, sourceKey);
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
