// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
/* eslint-disable no-await-in-loop */
import sharp from 'sharp';
import { renderMap } from './mapRender';
import { MapResponse } from './maps.mapper';

interface CompressOptions {
  maxKB?: number;
  minKB?: number;
  minQuality?: number;
  maxQuality?: number;
  minWidth?: number;
  stepLimit?: number;
}

type BestAtWidth = { buf: Buffer; q: number };
type FitResult = { fit: true; best: BestAtWidth };
type TooBigResult = { fit: false; minBuf: Buffer };
type QualitySearchResult = FitResult | TooBigResult;

export async function compressDataUrl(
  dataUrl: string,
  {
    maxKB = 50,
    minKB = 40,
    minQuality = 40,
    maxQuality = 95,
    minWidth = 320,
    stepLimit = 8,
  }: CompressOptions = {}
): Promise<string> {
  if (!dataUrl.startsWith('data:')) {
    throw new Error('data URL expected (data:image/...;base64,...)');
  }

  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  const input = Buffer.from(base64, 'base64');

  const meta = await sharp(input, { failOnError: false }).metadata();
  const startWidth = meta.width ?? 2000;

  const targetBytes = maxKB * 1024;
  const minBytes = minKB * 1024;
  const mime = 'image/jpeg';

  const isInputJpeg = dataUrl.startsWith('data:image/jpeg');
  if (
    isInputJpeg &&
    input.byteLength <= targetBytes &&
    input.byteLength >= minBytes
  ) {
    return dataUrl;
  }

  const encode = async (width: number, quality: number): Promise<Buffer> => {
    return sharp(input, { failOnError: false })
      .rotate()
      .resize({ width, fit: 'inside', withoutEnlargement: true })
      .jpeg({
        quality,
        mozjpeg: true,
        progressive: true,
        chromaSubsampling: '4:2:0',
      })
      .toBuffer();
  };

  const findBestQualityAtWidth = async (
    width: number
  ): Promise<QualitySearchResult> => {
    let lo = minQuality;
    let hi = Math.min(100, Math.max(minQuality, maxQuality)); // clamp

    let buf = await encode(width, hi);
    if (buf.byteLength <= targetBytes) {
      while (hi < 100) {
        const tryQ = Math.min(100, hi + 3);
        const tryBuf = await encode(width, tryQ);
        if (tryBuf.byteLength <= targetBytes) {
          buf = tryBuf;
          hi = tryQ;
        } else {
          break;
        }
      }
      return { fit: true, best: { buf, q: hi } };
    }

    const minBuf = await encode(width, lo);
    if (minBuf.byteLength > targetBytes) {
      return { fit: false, minBuf };
    }

    let best: BestAtWidth = { buf: minBuf, q: lo };
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      buf = await encode(width, mid);
      if (buf.byteLength <= targetBytes) {
        best = { buf, q: mid };
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return { fit: true, best };
  };

  let width = startWidth;
  let lastGood: Buffer | null = null;

  // eslint-disable-next-line no-plusplus
  for (let i = 0; i < stepLimit; i++) {
    const result = await findBestQualityAtWidth(width);

    if (result.fit) {
      const { buf } = result.best;
      return `data:${mime};base64,${buf.toString('base64')}`;
    }

    const tooBigBytes = result.minBuf.byteLength;
    const ratio = targetBytes / tooBigBytes;

    const scale = Math.sqrt(ratio) * 0.98;
    const nextWidth = Math.max(
      minWidth,
      Math.floor(width * Math.min(0.95, scale))
    );

    if (nextWidth === width || nextWidth <= minWidth) {
      lastGood = result.minBuf;
      break;
    }
    width = nextWidth;
  }

  const out =
    lastGood ??
    (await encode(Math.max(minWidth, Math.floor(startWidth / 2)), minQuality));
  return `data:${mime};base64,${out.toString('base64')}`;
}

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
