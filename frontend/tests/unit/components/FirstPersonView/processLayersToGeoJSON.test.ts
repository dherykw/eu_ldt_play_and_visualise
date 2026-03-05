// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Javier Serra Campos
 */
import { processLayersToGeoJSON } from '../../../../src/components/FirstPersonView/processLayersToGeoJSON';
import type { LayerConfig, MapSource } from '../../../../src/components/Maps/maps.interfaces';

const buildExtrusionLayer = (height: string | number, unit = 'M'): LayerConfig => ({
  id: 'buildings',
  rhfId: 'buildings-rhf',
  configuration: {
    type: 'fill-extrusion',
    height: height as unknown as string,
    color: '#ff0000',
    unit,
    visibility: 'true',
  },
});

const sources: MapSource[] = [
  {
    id: 'buildings',
    type: 'geojson',
    data: {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [0, 0],
                [1, 0],
                [1, 1],
                [0, 1],
                [0, 0],
              ],
            ],
          },
          properties: {
            AREA: 10,
          },
        },
        {
          type: 'Feature',
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [2, 2],
                [3, 2],
                [3, 3],
                [2, 3],
                [2, 2],
              ],
            ],
          },
          properties: {
            AREA: '30',
          },
        },
      ],
    },
  },
];

describe('processLayersToGeoJSON', () => {
  it('uses feature field value when height is a field name', () => {
    const layers = [buildExtrusionLayer('AREA', 'M')];

    const result = processLayersToGeoJSON(layers, sources);

    expect(result).not.toBeNull();
    const heights = result?.features.map((feature) => feature.properties?.vr_height);
    expect(heights).toEqual([10, 30]);
  });

  it('uses fixed numeric value when height is a numeric string and applies unit conversion', () => {
    const layers = [buildExtrusionLayer('20', 'DM')];

    const result = processLayersToGeoJSON(layers, sources);

    expect(result).not.toBeNull();
    const heights = result?.features.map((feature) => feature.properties?.vr_height);
    expect(heights).toEqual([2, 2]);
  });

  it('uses fixed numeric value when height is a number and applies unit conversion', () => {
    const layers = [buildExtrusionLayer(20, 'CM')];

    const result = processLayersToGeoJSON(layers, sources);

    expect(result).not.toBeNull();
    const heights = result?.features.map((feature) => feature.properties?.vr_height);
    expect(heights).toEqual([0.2, 0.2]);
  });
});
