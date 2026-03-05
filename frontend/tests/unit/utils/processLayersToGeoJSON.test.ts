// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Test Suite for processLayersToGeoJSON
 */

import { processLayersToGeoJSON } from '../../../src/components/FirstPersonView/processLayersToGeoJSON';
import { LayerConfig, MapSource } from '../../../src/components/Maps/maps.interfaces';
import { GeographicalBoundary } from '../../../src/models/municipalities.model';

describe('processLayersToGeoJSON', () => {
  it('should process visible circle layer with valid features and return FeatureCollection', () => {
    const mockBoundary: GeographicalBoundary = {
      minLongitude: -10,
      maxLongitude: 10,
      minLatitude: 40,
      maxLatitude: 50,
    };

    const mockSource: MapSource = {
      id: 'layer-1',
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [0, 45] as GeoJSON.Position,
            },
            properties: {
              name: 'Test Point 1',
              id: 1,
            },
          },
          {
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [5, 48] as GeoJSON.Position,
            },
            properties: {
              name: 'Test Point 2',
              id: 2,
            },
          },
        ],
      } as GeoJSON.FeatureCollection,
    };

    const mockLayer: LayerConfig = {
      id: 'layer-1',
      rhfId: 'layer-1',
      configuration: {
        type: 'circle',
        visibility: 'true',
        color: '#FF0000',
      },
    } as LayerConfig;

    const result = processLayersToGeoJSON([mockLayer], [mockSource], mockBoundary);

    expect(result).not.toBeNull();
    expect(result?.type).toBe('FeatureCollection');
    expect(result?.features).toHaveLength(2);

    expect(result?.features[0]).toEqual({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [0, 45],
      },
      properties: {
        name: 'Test Point 1',
        id: 1,
        vr_color: '#FF0000',
        vr_radius: 5,
      },
    });

    expect(result?.features[1]).toEqual({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [5, 48],
      },
      properties: {
        name: 'Test Point 2',
        id: 2,
        vr_color: '#FF0000',
        vr_radius: 5,
      },
    });
  });

  it('should process visible fill-extrusion layer with valid features and return FeatureCollection', () => {
    const mockBoundary: GeographicalBoundary = {
      minLongitude: -10,
      maxLongitude: 10,
      minLatitude: 40,
      maxLatitude: 50,
    };

    const mockSource: MapSource = {
      id: 'extrusion-layer-1',
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: {
              type: 'MultiPolygon',
              coordinates: [
                [
                  [
                    [0, 45],
                    [2, 45],
                    [2, 47],
                    [0, 47],
                    [0, 45],
                  ],
                ],
              ],
            },
            properties: {
              name: 'Building 1',
              height: 25,
            },
          },
          {
            type: 'Feature',
            geometry: {
              type: 'MultiPolygon',
              coordinates: [
                [
                  [
                    [3, 45],
                    [5, 45],
                    [5, 47],
                    [3, 47],
                    [3, 45],
                  ],
                ],
              ],
            },
            properties: {
              name: 'Building 2',
              height: 40,
            },
          },
        ],
      } as GeoJSON.FeatureCollection,
    };

    const mockLayer: LayerConfig = {
      id: 'extrusion-layer-1',
      rhfId: 'extrusion-layer-1',
      configuration: {
        type: 'fill-extrusion',
        visibility: 'true',
        height: 'height',
        unit: 'M',
        color: '#0066CC',
      },
    } as LayerConfig;

    const result = processLayersToGeoJSON([mockLayer], [mockSource], mockBoundary);

    expect(result).not.toBeNull();
    expect(result?.type).toBe('FeatureCollection');
    expect(result?.features).toHaveLength(2);

    expect(result?.features[0]).toEqual({
      type: 'Feature',
      geometry: {
        type: 'MultiPolygon',
        coordinates: [
          [
            [
              [0, 45],
              [2, 45],
              [2, 47],
              [0, 47],
              [0, 45],
            ],
          ],
        ],
      },
      properties: {
        name: 'Building 1',
        height: 25,
        vr_height: 25,
        vr_color: '#0066CC',
      },
    });

    expect(result?.features[1]).toEqual({
      type: 'Feature',
      geometry: {
        type: 'MultiPolygon',
        coordinates: [
          [
            [
              [3, 45],
              [5, 45],
              [5, 47],
              [3, 47],
              [3, 45],
            ],
          ],
        ],
      },
      properties: {
        name: 'Building 2',
        height: 40,
        vr_height: 40,
        vr_color: '#0066CC',
      },
    });
  });

  it('should process visible symbol (text) layer with valid features and return FeatureCollection', () => {
    const mockBoundary: GeographicalBoundary = {
      minLongitude: -10,
      maxLongitude: 10,
      minLatitude: 40,
      maxLatitude: 50,
    };

    const mockSource: MapSource = {
      id: 'text-layer-1',
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [0, 45] as GeoJSON.Position,
            },
            properties: {
              label: 'Street A',
              id: 1,
            },
          },
          {
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [5, 48] as GeoJSON.Position,
            },
            properties: {
              label: 'Street B',
              id: 2,
            },
          },
        ],
      } as GeoJSON.FeatureCollection,
    };

    const mockLayer: LayerConfig = {
      id: 'text-layer-1',
      rhfId: 'text-layer-1',
      configuration: {
        type: 'symbol',
        visibility: 'true',
        color: '#FFFFFF',
        propField: 'label',
      },
    } as LayerConfig;

    const result = processLayersToGeoJSON([mockLayer], [mockSource], mockBoundary);

    expect(result).not.toBeNull();
    expect(result?.type).toBe('FeatureCollection');
    expect(result?.features).toHaveLength(2);

    expect(result?.features[0]).toEqual({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [0, 45],
      },
      properties: {
        label: 'Street A',
        id: 1,
        vr_text: 'Street A',
        vr_text_size: 32,
        vr_color: '#FFFFFF',
      },
    });

    expect(result?.features[1]).toEqual({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [5, 48],
      },
      properties: {
        label: 'Street B',
        id: 2,
        vr_text: 'Street B',
        vr_text_size: 32,
        vr_color: '#FFFFFF',
      },
    });
  });

  it('should use feature field value when height is a field name', () => {
    const layers = [
      {
        id: 'buildings',
        rhfId: 'buildings-rhf',
        configuration: {
          type: 'fill-extrusion',
          height: 'AREA',
          color: '#ff0000',
          unit: 'M',
          visibility: 'true',
        },
      } as LayerConfig,
    ];

    const layerSources = [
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
      } as GeoJSON.FeatureCollection,
    ] as unknown as MapSource[];

    const result = processLayersToGeoJSON(layers, layerSources);

    expect(result).not.toBeNull();
    const heights = result?.features.map((feature) => feature.properties?.vr_height);
    expect(heights).toEqual([10, 30]);
  });

  it('should use fixed numeric value when height is a numeric string and apply unit conversion', () => {
    const layers = [
      {
        id: 'buildings',
        rhfId: 'buildings-rhf',
        configuration: {
          type: 'fill-extrusion',
          height: '20',
          color: '#ff0000',
          unit: 'DM',
          visibility: 'true',
        },
      } as LayerConfig,
    ];

    const layerSources = [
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
      } as GeoJSON.FeatureCollection,
    ] as unknown as MapSource[];

    const result = processLayersToGeoJSON(layers, layerSources);

    expect(result).not.toBeNull();
    const heights = result?.features.map((feature) => feature.properties?.vr_height);
    expect(heights).toEqual([2, 2]);
  });

  it('should use fixed numeric value when height is a number and apply unit conversion', () => {
    const layers = [
      {
        id: 'buildings',
        rhfId: 'buildings-rhf',
        configuration: {
          type: 'fill-extrusion',
          height: 20 as unknown as string,
          color: '#ff0000',
          unit: 'CM',
          visibility: 'true',
        },
      } as LayerConfig,
    ];

    const layerSources = [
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
      } as GeoJSON.FeatureCollection,
    ] as unknown as MapSource[];

    const result = processLayersToGeoJSON(layers, layerSources);

    expect(result).not.toBeNull();
    const heights = result?.features.map((feature) => feature.properties?.vr_height);
    expect(heights).toEqual([0.2, 0.2]);
  });
});
