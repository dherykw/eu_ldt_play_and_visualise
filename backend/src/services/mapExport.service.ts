// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 */
import sharp from 'sharp';
import { sortLayers } from '@ldt-pv/shared';
import { renderMap } from '../utils/mapRender.js';
import {
  createLegend,
  createSvgWrapper,
  getData,
  getLayers,
} from '../utils/mapExport.js';
import { GeoJSONFeatureCollection } from '../utils/apiResponseTransformer/commonGeoJsonUtils.js';
import { DataLayerDataType } from '../types/dataLayer.types.js';
import { ExportParams } from '../types/export.type.js';
import { MapResponse } from '../utils/maps.mapper.js';

export async function exportMapAsImage(
  mapData: Omit<MapResponse, 'owner'> | null,
  exportData: ExportParams
): Promise<Buffer> {
  const { format, width, height, legend, layers: onlyLayers } = exportData;

  if (!mapData) {
    throw new Error('map not found');
  }

  const buffer = await renderMap(mapData, width, height, onlyLayers);

  let imageProcessor = sharp(buffer, {
    raw: { width, height, channels: 4 },
  });

  if (legend) {
    const filteredLayers =
      onlyLayers.length > 0
        ? (mapData?.layers.filter(
            (layer) => layer?.layerId && onlyLayers.includes(layer.layerId)
          ) ?? [])
        : (mapData?.layers ?? []);

    const layers = getLayers(filteredLayers);

    if (layers.length > 0) {
      const leyendLayers = layers.map((layer) => ({
        label: layer.label,
        color: layer.color,
      }));
      const imageLegend = createLegend(leyendLayers, width, height);
      const legendBuffer = await sharp(Buffer.from(imageLegend))
        .png()
        .toBuffer();
      imageProcessor = imageProcessor.composite([
        { input: legendBuffer, gravity: 'southeast' },
      ]);
    }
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
  mapData: MapResponse | null,
  onlyLayers: string[] = []
): Promise<GeoJSONFeatureCollection> {
  if (!mapData) {
    throw new Error('map not found');
  }

  const sortedLayers = sortLayers(mapData?.layers);

  const filteredLayers =
    onlyLayers.length > 0
      ? sortedLayers.filter(
          (layer) => layer?.layerId && onlyLayers.includes(layer.layerId)
        )
      : sortedLayers;

  const uniqueLayersMap = new Map(
    filteredLayers.map((layer) => [layer.id, layer])
  );

  const uniqueLayers = [...uniqueLayersMap.values()];

  const allFeatureCollections: GeoJSONFeatureCollection[] = [];

  for (const layer of uniqueLayers) {
    const dataSource = await getData(layer.id, DataLayerDataType.GEO);
    if (dataSource) {
      allFeatureCollections.push(dataSource as GeoJSONFeatureCollection);
    }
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
