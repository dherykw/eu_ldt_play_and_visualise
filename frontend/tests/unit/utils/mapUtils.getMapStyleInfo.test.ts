// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { StyleSpecification } from 'react-map-gl/maplibre';
import { getMapStyleInfo } from '../../../src/utils/mapUtils';

describe('getMapStyleInfo', () => {
  it('should extract unique text-font values from layers', () => {
    const mapStyle: StyleSpecification = {
      version: 8,
      name: 'Test Style',
      sources: {},
      layers: [
        {
          id: 'layer1',
          type: 'symbol',
          source: 'some-source',
          layout: {
            'text-font': ['Open Sans Regular', 'Arial Unicode MS Regular'],
          },
        },
        {
          id: 'layer2',
          type: 'symbol',
          source: 'some-source',
          layout: {
            'text-font': ['Roboto Medium'],
          },
        },
        {
          id: 'layer3',
          type: 'symbol',
          source: 'some-source',
          layout: {
            'text-font': ['Open Sans Regular'],
          },
        },
        {
          id: 'layer4',
          type: 'fill', // Layer without text-font
          source: 'some-source',
        },
      ],
    };

    const result = getMapStyleInfo(mapStyle);
    expect(result.fonts).toEqual(
      expect.arrayContaining(['Open Sans Regular', 'Arial Unicode MS Regular', 'Roboto Medium']),
    );
    expect(result.fonts.length).toBe(3); // Ensure uniqueness
  });

  it('should return an empty array if no text-font values are found', () => {
    const mapStyle: StyleSpecification = {
      version: 8,
      name: 'Test Style',
      sources: {},
      layers: [
        {
          id: 'layer1',
          type: 'fill',
          source: 'some-source',
        },
        {
          id: 'layer2',
          type: 'line',
          source: 'some-source',
          layout: {
            'line-cap': 'round',
          },
        },
      ],
    };

    const result = getMapStyleInfo(mapStyle);
    expect(result.fonts).toEqual([]);
  });

  it('should handle empty mapStyle object', () => {
    const mapStyle: StyleSpecification = {
      version: 8,
      name: 'Empty Style',
      sources: {},
      layers: [],
    };

    const result = getMapStyleInfo(mapStyle);
    expect(result.fonts).toEqual([]);
  });

  it('should handle layers with missing layout property', () => {
    const mapStyle: StyleSpecification = {
      version: 8,
      name: 'Test Style',
      sources: {},
      layers: [
        {
          id: 'layer1',
          type: 'symbol',
          source: 'some-source',
        },
      ],
    };

    const result = getMapStyleInfo(mapStyle);
    expect(result.fonts).toEqual([]);
  });

  it('should handle text-font as a single string', () => {
    const mapStyle: StyleSpecification = {
      version: 8,
      name: 'Single Font Style',
      sources: {},
      layers: [
        {
          id: 'layer1',
          type: 'symbol',
          source: 'some-source',
          layout: {
            'text-font': ['Montserrat Regular'],
          },
        },
      ],
    };

    const result = getMapStyleInfo(mapStyle);
    expect(result.fonts).toEqual(['Montserrat Regular']);
  });

  it('should handle text-font as an array of strings', () => {
    const mapStyle: StyleSpecification = {
      version: 8,
      name: 'Multiple Fonts Style',
      sources: {},
      layers: [
        {
          id: 'layer1',
          type: 'symbol',
          source: 'some-source',
          layout: {
            'text-font': ['Lato Bold', 'Lato Italic'],
          },
        },
      ],
    };

    const result = getMapStyleInfo(mapStyle);
    expect(result.fonts).toEqual(['Lato Bold', 'Lato Italic']);
  });

  it('should handle multiple layers with different font types', () => {
    const mapStyle: StyleSpecification = {
      version: 8,
      name: 'Mixed Fonts Style',
      sources: {},
      layers: [
        {
          id: 'layer1',
          type: 'symbol',
          source: 'some-source',
          layout: {
            'text-font': ['FontA', 'FontB'],
          },
        },
        {
          id: 'layer2',
          type: 'symbol',
          source: 'some-source',
          layout: {
            'text-font': ['FontC'],
          },
        },
        {
          id: 'layer3',
          type: 'symbol',
          source: 'some-source',
          layout: {
            'text-font': ['FontA', 'FontD'],
          },
        },
      ],
    };

    const result = getMapStyleInfo(mapStyle);
    expect(result.fonts).toEqual(expect.arrayContaining(['FontA', 'FontB', 'FontC', 'FontD']));
    expect(result.fonts.length).toBe(4);
  });
});
