// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { compressDataUrl } from '../../../src/utils/mapImageReduce';

let metaWidth = 2000;

vi.mock('sharp', () => {
  const mockSharp = vi.fn(() => {
    const state = {
      width: metaWidth,
      quality: 80,
      fmt: 'jpeg' as 'jpeg' | 'webp' | 'avif',
    };

    const builder: any = {
      metadata: vi.fn(async () => ({ width: metaWidth })),
      rotate: vi.fn(() => builder),
      resize: vi.fn(({ width }: { width: number }) => {
        state.width = width;
        return builder;
      }),
      jpeg: vi.fn(({ quality }: { quality: number }) => {
        state.fmt = 'jpeg';
        state.quality = quality;
        return builder;
      }),
      webp: vi.fn(({ quality }: { quality: number }) => {
        state.fmt = 'webp';
        state.quality = quality;
        return builder;
      }),
      avif: vi.fn(({ quality }: { quality: number }) => {
        state.fmt = 'avif';
        state.quality = quality;
        return builder;
      }),
      toBuffer: vi.fn(async () => {
        const size = Math.max(1, Math.floor(state.width * state.quality));
        return Buffer.alloc(size);
      }),
    };

    return builder;
  });

  return { default: mockSharp };
});

vi.mock('@maplibre/maplibre-gl-native', () => {
  const mockMapInstance = {
    load: vi.fn((style, callback) => callback(null)),
    addSource: vi.fn(),
    addLayer: vi.fn(),
    render: vi.fn((options, callback) =>
      callback(null, Buffer.from('mocked-pixel-data'))
    ),
    release: vi.fn(),
  };
  return {
    default: {
      Map: vi.fn(() => mockMapInstance),
    },
    Map: vi.fn(() => mockMapInstance),
  };
});

const makeDataUrl = (mime: string, bytes: number) =>
  `data:${mime};base64,${Buffer.alloc(bytes).toString('base64')}`;

const decodedLen = (dataUrl: string) =>
  Buffer.from(dataUrl.split(',')[1], 'base64').byteLength;

describe('compressDataUrl', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    metaWidth = 2000;
  });

  it('throws an error if it is not a data URL', async () => {
    await expect(compressDataUrl('not-data-url')).rejects.toThrow(
      'data URL expected (data:image/...;base64,...)'
    );
  });

  it('returns the original data URL if it is already within the range (jpeg)', async () => {
    const original = makeDataUrl('image/jpeg', 45 * 1024);
    const out = await compressDataUrl(original);
    expect(out).toBe(original);
  });

  it('reduce quality only (without resizing) until it fits the target (jpeg)', async () => {
    metaWidth = 1000;
    const bigPng = makeDataUrl('image/png', 200 * 1024);

    const out = await compressDataUrl(bigPng, {
      maxKB: 50,
      minKB: 40,
    });
    expect(out.startsWith('data:image/jpeg;base64,')).toBe(true);
    expect(decodedLen(out)).toBeLessThanOrEqual(50 * 1024);
    expect(decodedLen(out)).toBeGreaterThan(0);
  });

  it('resize (in addition to quality) when even minQuality is too large', async () => {
    metaWidth = 4000;
    const bigJpeg = makeDataUrl('image/jpeg', 300 * 1024);

    const out = await compressDataUrl(bigJpeg, {
      maxKB: 50,
      minKB: 40,
    });
    expect(out.startsWith('data:image/jpeg;base64,')).toBe(true);
    expect(decodedLen(out)).toBeLessThanOrEqual(50 * 1024);
  });

  it('use the stepLimit fallback: encode to half-width with minQuality when there is no lastGood', async () => {
    metaWidth = 2000;
    const veryBig = makeDataUrl('image/jpeg', 500 * 1024);

    const out = await compressDataUrl(veryBig, {
      maxKB: 50,
      minKB: 40,
      stepLimit: 1,
      minWidth: 320,
      minQuality: 40,
    });

    expect(out.startsWith('data:image/jpeg;base64,')).toBe(true);
    expect(decodedLen(out)).toBe(1000 * 40);
  });

  it('if the original is out of range, it does not make an early return even if it is a JPEG.', async () => {
    const tooSmall = makeDataUrl('image/jpeg', 10 * 1024);
    metaWidth = 1000;

    const out = await compressDataUrl(tooSmall, {
      maxKB: 50,
      minKB: 40,
    });
    expect(out).not.toBe(tooSmall);
    expect(out.startsWith('data:image/jpeg;base64,')).toBe(true);
  });

  it('increases quality by +3 to the maximum possible (reaches 100 if possible)', async () => {
    metaWidth = 500;

    const bigAny = makeDataUrl('image/png', 150 * 1024);

    const out = await compressDataUrl(bigAny, {
      maxKB: 50,
      minKB: 40,
    });

    expect(out.startsWith('data:image/jpeg;base64,')).toBe(true);
    expect(decodedLen(out)).toBe(500 * 100);
  });
});
