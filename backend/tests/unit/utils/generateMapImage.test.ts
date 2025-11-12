// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import { describe, it, expect, vi } from 'vitest';
import sharp from 'sharp';
import { MapScope } from '../../../src/types/map.types';
import { compressDataUrl } from '../../../src/utils/mapImageReduce';
import { renderMap } from '../../../src/utils/mapRender';
import { MapResponse } from '../../../src/utils/maps.mapper';
import { generateMapImage } from '../../../src/utils/generateMapImage';

vi.mock('sharp', () => {
  const sharpInstance = {
    jpeg: vi.fn().mockReturnThis(),
    toBuffer: vi.fn(),
  };

  return { default: vi.fn().mockReturnValue(sharpInstance) };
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

vi.mock('../../../src/utils/mapRender', () => ({
  renderMap: vi.fn(),
}));

vi.mock('../../../src/utils/mapImageReduce', () => ({
  compressDataUrl: vi.fn(),
}));

describe('generateMapImage', () => {
  it('should generate the image correctly', async () => {
    const mockMapData: MapResponse = {
      id: 'map1',
      layers: [],
      name: '',
      owner: '',
      scope: MapScope.PUBLIC,
      description: '',
      style_url: '',
      map_image: '',
      municipalities: [],
      plots: [],
    };
    const width = 1920;
    const height = 1080;

    const mockRawBuffer = Buffer.from('raw_pixel_data');
    const mockJpegBuffer = Buffer.from('jpeg_data');
    const expectedDataUrl = `data:image/jpeg;base64,${mockJpegBuffer.toString('base64')}`;
    const mockCompressedImage = 'data:image/jpeg;base64,compressed_data';

    vi.mocked(renderMap).mockResolvedValue(mockRawBuffer);
    vi.mocked(compressDataUrl).mockResolvedValue(mockCompressedImage);

    const sharpInstance = sharp(mockRawBuffer, {
      raw: {
        width,
        height,
        channels: 4,
      },
    });

    vi.mocked(sharpInstance.toBuffer as any).mockResolvedValue(mockJpegBuffer);

    const result = await generateMapImage(mockMapData);

    expect(result).toBe(mockCompressedImage);
    expect(renderMap).toHaveBeenCalledWith(mockMapData, width, height);
    expect(compressDataUrl).toHaveBeenCalledWith(expectedDataUrl);
  });
});
