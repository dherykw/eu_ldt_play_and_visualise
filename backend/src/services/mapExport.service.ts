// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import sharp from 'sharp';
import { renderMapID } from '../utils/mapRender.js';
import {
  createLegend,
  createSvgWrapper,
  getData,
  getLayers,
} from '../utils/mapExport.js';
import { GeoJSONFeatureCollection } from '../utils/apiResponseTransformer/commonGeoJsonUtils.js';
import { DataLayerDataType } from '../types/dataLayer.types.js';
import { getMapByIdService } from './map.service.js';
import { ExportParams } from '../types/export.type.js';
import { sortLayers } from '../utils/mapsLayers.js';

export async function exportMapAsImage(
  mapId: string,
  userId: string,
  exportData: ExportParams,
  onlyLayers: string[] = []
): Promise<Buffer> {
  const { format, width, height, legend } = exportData;

  const mapData = await getMapByIdService(mapId, userId);

  if (!mapData) {
    throw new Error('map not found');
  }

  const buffer = await renderMapID(mapId, userId, width, height, onlyLayers);

  const filteredLayers =
    onlyLayers.length > 0
      ? (mapData?.layers.filter((layer) =>
          onlyLayers.includes(layer?.configuration?.key)
        ) ?? [])
      : (mapData?.layers ?? []);

  const layers = getLayers(filteredLayers);

  let imageProcessor = sharp(buffer, {
    raw: { width, height, channels: 4 },
  });

  if (legend) {
    const imageLegend = createLegend(layers, width, height);
    const legendBuffer = await sharp(Buffer.from(imageLegend)).png().toBuffer();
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
      const svgString = createSvgWrapper(pngBuffer, width, height);
      finalBuffer = Buffer.from(svgString, 'utf-8');
      break;
    }
    default:
      finalBuffer = await imageProcessor.png().toBuffer();
      break;
  }
  return finalBuffer;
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
