// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 */
import sharp from 'sharp';
import { compressDataUrl } from './mapImageReduce.js';
import { renderMap } from './mapRender.js';
import { MapResponse } from './maps.mapper.js';

export async function generateMapImage(mapData: MapResponse) {
  const width = 1920;
  const height = 1080;
  const buffer = await renderMap(mapData, width, height);
  const jpegBuffer = await sharp(buffer, {
    raw: {
      width,
      height,
      channels: 4,
    },
  })
    .jpeg({ quality: 90 })
    .toBuffer();
  const base64String = jpegBuffer.toString('base64');
  const imageFull = `data:image/jpeg;base64,${base64String}`;

  const image = await compressDataUrl(imageFull);

  return image;
}
