// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import {
  Boundary,
  calculateZoomFromBounds,
  combineBoundaries,
  createLegend,
  createSvgWrapper,
  DEFAULT_BOUNDARY,
  getCombinedBoundary,
  validateExportData,
} from '../../../src/utils/mapExport';
import { Municipality } from '../../../src/utils/maps.mapper';

const mun1: Municipality = {
  id: 'mun1',
  name: 'Municipality 1',
  geographicalBoundary: {
    minLatitude: 40,
    minLongitude: -10,
    maxLatitude: 42,
    maxLongitude: -8,
  },
};

const mun2: Municipality = {
  id: 'mun2',
  name: 'Municipality 2',
  geographicalBoundary: {
    minLatitude: 41,
    minLongitude: -9,
    maxLatitude: 43,
    maxLongitude: -7,
  },
};

const munPoint: Municipality = {
  id: 'munPoint',
  name: 'Municipality Point',
  geographicalBoundary: {
    minLatitude: 50,
    minLongitude: 5,
    maxLatitude: 50,
    maxLongitude: 5,
  },
};

describe('createLegendSvg', () => {
  it('should create a single-column legend for a few items', () => {
    const items = [
      { label: 'Water', color: '{"type":"FIX","default":"#4a90e2ff"}' },
    ];
    const svg = createLegend(items, 500, 500);
    expect(svg).toContain('Water');
    expect(svg).toContain('fill="#4a90e2ff"');
    expect(svg).not.toContain('x="150"');
  });

  it('should create a multi-column legend for many items', () => {
    const items = Array.from({ length: 20 }, (_, i) => ({
      label: `Item ${i + 1}`,
      color: `{"type":"FIX","default":"#${i.toString().padStart(6, '0')}}`,
    }));

    const svg = createLegend(items, 800, 200);

    expect(svg).toContain('Item 1');
    expect(svg).toContain('Item 20');
    expect(svg).toMatch(/x="\d{3,}"/);
  });

  it('should stop adding columns if maxWidth is exceeded', () => {
    const items = Array.from({ length: 20 }, (_, i) => ({
      label: `Very Long Label Name ${i + 1}`,
      color: `#000`,
    }));

    const svg = createLegend(items, 300, 200);

    expect(svg).not.toContain('Very Long Label Name 15');
  });

  it('should return an empty string if no items are provided', () => {
    expect(createLegend([], 500, 500)).toBe('');
  });
});

describe('getCombinedBoundary', () => {
  it('should return the default boundary for an empty array', () => {
    expect(getCombinedBoundary([])).toEqual(DEFAULT_BOUNDARY);
  });

  it('should return the boundary of a single municipality', () => {
    expect(getCombinedBoundary([mun1])).toEqual(mun1.geographicalBoundary);
  });

  it('should correctly combine the boundaries of multiple municipalities', () => {
    const combined = getCombinedBoundary([mun1, mun2]);
    const expected: Boundary = {
      minLatitude: 40,
      minLongitude: -10,
      maxLatitude: 43,
      maxLongitude: -7,
    };
    expect(combined).toEqual(expected);
  });
});

describe('combineBoundaries', () => {
  it('should calculate the center of a combined boundary', () => {
    const center = combineBoundaries([mun1, mun2]);
    const expected = {
      latitude: (40 + 43) / 2,
      longitude: (-10 + -7) / 2,
    };
    expect(center).toEqual(expected);
  });

  it('should return the center of the default boundary for an empty array', () => {
    const center = combineBoundaries([]);
    expect(center).toEqual({ latitude: 53, longitude: 7.75 });
  });
});

describe('calculateZoomFromBounds', () => {
  const mapWidth = 800;
  const mapHeight = 600;

  it('should return a default zoom level for a single point boundary', () => {
    const zoom = calculateZoomFromBounds([munPoint], mapWidth, mapHeight);
    expect(zoom).toBe(15);
  });

  it('should calculate a zoom level for a given boundary and map size', () => {
    const zoom = calculateZoomFromBounds([mun1, mun2], mapWidth, mapHeight);
    expect(typeof zoom).toBe('number');
    expect(zoom).toBeGreaterThan(0);
    expect(zoom).toBeCloseTo(6.62, 2);
  });

  it('should return a higher zoom level for a smaller area', () => {
    const zoomForSmallArea = calculateZoomFromBounds(
      [mun1],
      mapWidth,
      mapHeight
    );
    const zoomForLargeArea = calculateZoomFromBounds(
      [mun1, mun2],
      mapWidth,
      mapHeight
    );
    expect(zoomForSmallArea).toBeGreaterThan(zoomForLargeArea);
  });

  it('should decrease the zoom level when padding is increased', () => {
    const zoomWithSmallPadding = calculateZoomFromBounds(
      [mun1, mun2],
      mapWidth,
      mapHeight,
      20
    );
    const zoomWithLargePadding = calculateZoomFromBounds(
      [mun1, mun2],
      mapWidth,
      mapHeight,
      100
    );
    expect(zoomWithSmallPadding).toBeGreaterThan(zoomWithLargePadding);
  });
});

describe('createSvgWrapper', () => {
  it('should create a valid SVG string with the correct dimensions and data', () => {
    const imageBuffer = Buffer.from('fake-image-data');
    const width = 100;
    const height = 150;

    const svg = createSvgWrapper(imageBuffer, width, height);

    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg.endsWith('</svg>')).toBe(true);

    expect(svg).toContain(`width="${width}"`);
    expect(svg).toContain(`height="${height}"`);
    expect(svg).toContain(`viewBox="0 0 ${width} ${height}"`);

    const base64Image = imageBuffer.toString('base64');
    expect(svg).toContain('xlink:href="data:image/png;base64,');
    expect(svg).toContain(base64Image);
  });
});

describe('validateExportData', () => {
  it('should return parsed object for valid export data', () => {
    const testData = {
      format: 'png',
      width: 1312,
      height: 914,
      legend: true,
      layers: ['cd44ec4c-942f-42cd-86b6-315bab2353a6'],
    };

    const result = validateExportData(JSON.stringify(testData));
    expect(result).toEqual(testData);
  });

  it('should return parsed object for valid export data without layers', () => {
    const testData = {
      format: 'jpeg',
      width: 1312,
      height: 914,
      legend: true,
      layers: [],
    };

    const result = validateExportData(JSON.stringify(testData));
    expect(result).toEqual(testData);
  });

  it('should return parsed object for valid export data without legend', () => {
    const testData = {
      format: 'svg',
      width: 1312,
      height: 914,
      legend: false,
      layers: [],
    };

    const result = validateExportData(JSON.stringify(testData));
    expect(result).toEqual(testData);
  });

  it('should return false for invalid export data', () => {
    const testData = JSON.stringify({
      width: 1312,
      height: 914,
      legend: true,
      layers: ['cd44ec4c-942f-42cd-86b6-315bab2353a6'],
    });

    expect(validateExportData(testData)).toBe(false);
  });

  it('should return false for unknown format', () => {
    const testData = JSON.stringify({
      format: 'unknown',
      width: 1312,
      height: 914,
      legend: true,
      layers: ['cd44ec4c-942f-42cd-86b6-315bab2353a6'],
    });

    expect(validateExportData(testData)).toBe(false);
  });

  it('should return false for non uuids in layers', () => {
    const testData = JSON.stringify({
      format: 'png',
      width: 1312,
      height: 914,
      legend: true,
      layers: ['invalid-uuid'],
    });

    expect(validateExportData(testData)).toBe(false);
  });

  it('should return parsed object for valid export data with double UUID layers', () => {
    const testData = {
      format: 'png',
      width: 1312,
      height: 914,
      legend: true,
      layers: ['cd44ec4c-942f-42cd-86b6-315bab2353a6::a1b2c3d4-e5f6-7890-abcd-ef1234567890'],
    };

    const result = validateExportData(JSON.stringify(testData));
    expect(result).toEqual(testData);
  });

  it('should return false for invalid double UUID layers', () => {
    const testData = JSON.stringify({
      format: 'png',
      width: 1312,
      height: 914,
      legend: true,
      layers: ['not-a-uuid::also-not-a-uuid'],
    });

    expect(validateExportData(testData)).toBe(false);
  });

  it('should return false for single valid UUID and invalid UUID in double layer', () => {
    const testData = JSON.stringify({
      format: 'png',
      width: 1312,
      height: 914,
      legend: true,
      layers: ['cd44ec4c-942f-42cd-86b6-315bab2353a6::invalid'],
    });

    expect(validateExportData(testData)).toBe(false);
  });

  it('should return false for out of range dimensions', () => {
    const testData = JSON.stringify({
      format: 'png',
      width: 13120,
      height: 914,
      legend: true,
      layers: [],
    });

    expect(validateExportData(testData)).toBe(false);
  });

  it('should return false for invalid JSON data', () => {
    expect(validateExportData('not-valid-json')).toBe(false);
  });
});
