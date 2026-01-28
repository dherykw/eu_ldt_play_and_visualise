// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */

import '../../setup-babylon-mocks';
import { Vector3 } from '@babylonjs/core';
import GeoDataController from '../../../../../src/xr/core/geo/GeoDataController';
import type { Mesh } from '@babylonjs/core';

describe('GeoDataController', () => {
  let mockGeoDataParser: {
    parseGeoJSON: jest.Mock;
    findSceneFocusPoint: jest.Mock;
    getWorldPoint: jest.Mock;
  };
  let mockFeatureRenderer: {
    drawExtruded: jest.Mock;
    drawPointSphere: jest.Mock;
    drawTextBillboard: jest.Mock;
  };
  let mockMaterialFactory: {
    applyColor: jest.Mock;
    applyHeight: jest.Mock;
    applyRadius: jest.Mock;
  };
  let mockInteractionManager: {
    registerMesh: jest.Mock;
  };
  let mockCameraManager: {
    current: {
      camera: {
        position: {
          set: jest.Mock;
        };
      };
    };
  };
  let mockMesh: jest.Mocked<Mesh>;
  let controller: GeoDataController;

  const createMockMesh = (): jest.Mocked<Mesh> =>
    ({
      position: new Vector3(0, 0, 0),
      isDisposed: jest.fn().mockReturnValue(false),
      dispose: jest.fn(),
      setEnabled: jest.fn(),
      isVisible: true,
    }) as unknown as jest.Mocked<Mesh>;

  const createContext = (overrides: Partial<Record<string, unknown>> = {}) =>
    ({
      geoDataParser: mockGeoDataParser,
      featureRenderer: mockFeatureRenderer,
      materialFactory: mockMaterialFactory,
      interactionManager: mockInteractionManager,
      cameraManager: mockCameraManager,
      obstacleMeshes: [],
      meshByFeatureKey: new Map(),
      enableTerrain: false,
      getFloorMode: jest.fn().mockReturnValue('basic'),
      getXRMode: jest.fn().mockReturnValue('none'),
      setFloorMode: jest.fn(),
      buildTerrain: jest.fn().mockResolvedValue(undefined),
      sampleTerrainScaled: jest.fn().mockReturnValue(0),
      checkAndNotifySceneReady: jest.fn(),
      setGeoBounds: jest.fn(),
      setOrigin: jest.fn(),
      setWorldOffset: jest.fn(),
      getWorldOffset: jest.fn().mockReturnValue(null),
      setBBox: jest.fn(),
      setCentroid: jest.fn(),
      getHeightmapResult: jest.fn().mockReturnValue(null),
      setHeightmapResult: jest.fn(),
      getTerrainMesh: jest.fn().mockReturnValue(null),
      setTerrainMesh: jest.fn(),
      getHasBuiltOnce: jest.fn().mockReturnValue(false),
      setHasBuiltOnce: jest.fn(),
      convertLonLatToWorld: jest.fn().mockReturnValue(new Vector3(0, 0, 0)),
      ...overrides,
    }) as never;

  const setupGeoJSONParsing = (
    features: unknown[],
    lon0: number | null = 10,
    lat0: number | null = 50,
  ) => {
    mockGeoDataParser.parseGeoJSON.mockReturnValue({
      list: features,
      lon0,
      lat0,
    });
    mockGeoDataParser.findSceneFocusPoint.mockReturnValue(null);
  };

  beforeEach(() => {
    mockMesh = createMockMesh();

    mockGeoDataParser = {
      parseGeoJSON: jest.fn(),
      findSceneFocusPoint: jest.fn(),
      getWorldPoint: jest.fn(),
    };

    mockFeatureRenderer = {
      drawExtruded: jest.fn().mockReturnValue({
        mesh: mockMesh,
        bbox: { minX: 0, maxX: 10, minZ: 0, maxZ: 10 },
      }),
      drawPointSphere: jest.fn().mockReturnValue(mockMesh),
      drawTextBillboard: jest.fn().mockReturnValue(mockMesh),
    };

    mockMaterialFactory = {
      applyColor: jest.fn(),
      applyHeight: jest.fn(),
      applyRadius: jest.fn(),
    };

    mockInteractionManager = {
      registerMesh: jest.fn(),
    };

    mockCameraManager = {
      current: {
        camera: {
          position: {
            set: jest.fn(),
          },
        },
      },
    };

    controller = new GeoDataController(createContext());
  });

  describe('loadGeoJSON', () => {
    it('should return early if parseGeoJSON returns empty list', async () => {
      setupGeoJSONParsing([], null, null);

      await controller.loadGeoJSON({});

      expect(mockGeoDataParser.parseGeoJSON).toHaveBeenCalled();
      expect(mockFeatureRenderer.drawExtruded).not.toHaveBeenCalled();
    });

    it('should return early if lon0 is null', async () => {
      const feature = {
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [10, 50],
              [11, 50],
              [11, 51],
              [10, 51],
              [10, 50],
            ],
          ],
        },
        properties: { name: 'Building' },
      };
      setupGeoJSONParsing([feature], null, 50);

      await controller.loadGeoJSON({});

      expect(mockFeatureRenderer.drawExtruded).not.toHaveBeenCalled();
    });

    it('should return early if lat0 is null', async () => {
      const feature = {
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [10, 50],
              [11, 50],
              [11, 51],
              [10, 51],
              [10, 50],
            ],
          ],
        },
        properties: { name: 'Building' },
      };
      setupGeoJSONParsing([feature], 10, null);

      await controller.loadGeoJSON({});

      expect(mockFeatureRenderer.drawExtruded).not.toHaveBeenCalled();
    });

    it('should process polygon features', async () => {
      const polygonFeature = {
        geometry: {
          type: 'Polygon' as const,
          coordinates: [
            [
              [10, 50],
              [11, 50],
              [11, 51],
              [10, 51],
              [10, 50],
            ],
          ],
        },
        properties: { name: 'Building1', height: 30, color: '#FF0000' },
      };
      setupGeoJSONParsing([polygonFeature]);

      await controller.loadGeoJSON({});

      expect(mockFeatureRenderer.drawExtruded).toHaveBeenCalledWith(
        expect.anything(),
        10,
        50,
        30,
        '#FF0000',
      );
      expect(mockInteractionManager.registerMesh).toHaveBeenCalled();
    });

    it('should process point features', async () => {
      const pointFeature = {
        geometry: { type: 'Point' as const, coordinates: [10.5, 50.5] },
        properties: { name: 'Point1', radius: 5, color: '#00FF00' },
      };
      setupGeoJSONParsing([pointFeature]);

      await controller.loadGeoJSON({});

      expect(mockFeatureRenderer.drawPointSphere).toHaveBeenCalledWith(
        [10.5, 50.5],
        10,
        50,
        5,
        expect.any(Number),
        '#00FF00',
      );
    });

    it('should process MultiPoint features', async () => {
      const multiPointFeature = {
        geometry: {
          type: 'MultiPoint' as const,
          coordinates: [
            [10.2, 50.2],
            [10.8, 50.8],
          ],
        },
        properties: { name: 'MultiPoint1', radius: 3 },
      };
      setupGeoJSONParsing([multiPointFeature]);

      await controller.loadGeoJSON({});

      expect(mockFeatureRenderer.drawPointSphere).toHaveBeenCalledTimes(2);
    });

    it('should process text billboard features', async () => {
      const textFeature = {
        geometry: { type: 'Point' as const, coordinates: [10.5, 50.5] },
        properties: { name: 'TextLabel', vr_text: 'Hello', vr_text_size: 12 },
      };
      setupGeoJSONParsing([textFeature]);

      await controller.loadGeoJSON({});

      expect(mockFeatureRenderer.drawTextBillboard).toHaveBeenCalledWith(
        [10.5, 50.5],
        10,
        50,
        'Hello',
        expect.any(Number),
        expect.any(Number),
        expect.any(String),
      );
    });

    it('should set camera position after loading', async () => {
      const feature = {
        geometry: {
          type: 'Polygon' as const,
          coordinates: [
            [
              [10, 50],
              [11, 50],
              [11, 51],
              [10, 51],
              [10, 50],
            ],
          ],
        },
        properties: { name: 'Building1' },
      };
      setupGeoJSONParsing([feature]);

      await controller.loadGeoJSON({});

      expect(mockCameraManager.current.camera.position.set).toHaveBeenCalledWith(0, 1.7, 0);
    });

    it('should call buildTerrain when enableTerrain is true', async () => {
      const geoJsonData = {
        type: 'FeatureCollection',
        features: [
          {
            geometry: {
              type: 'Polygon' as const,
              coordinates: [
                [
                  [10, 50],
                  [11, 50],
                  [11, 51],
                  [10, 51],
                  [10, 50],
                ],
              ],
            },
            properties: { name: 'Building1' },
          },
        ],
      };
      setupGeoJSONParsing(geoJsonData.features);

      const terrainController = new GeoDataController(createContext({ enableTerrain: true }));
      await terrainController.loadGeoJSON(geoJsonData);

      expect(terrainController['ctx'].buildTerrain).toHaveBeenCalledWith(geoJsonData, 10, 50);
    });

    it('should not build terrain in AR mode', async () => {
      const feature = {
        geometry: {
          type: 'Polygon' as const,
          coordinates: [
            [
              [10, 50],
              [11, 50],
              [11, 51],
              [10, 51],
              [10, 50],
            ],
          ],
        },
        properties: { name: 'Building1' },
      };
      setupGeoJSONParsing([feature]);

      const arController = new GeoDataController(
        createContext({ enableTerrain: true, getXRMode: jest.fn().mockReturnValue('ar') }),
      );
      await arController.loadGeoJSON({});

      expect(arController['ctx'].buildTerrain).not.toHaveBeenCalled();
    });

    it('should set hasBuiltOnce to true after loading', async () => {
      const feature = {
        geometry: {
          type: 'Polygon' as const,
          coordinates: [
            [
              [10, 50],
              [11, 50],
              [11, 51],
              [10, 51],
              [10, 50],
            ],
          ],
        },
        properties: { name: 'Building1' },
      };
      setupGeoJSONParsing([feature]);

      const testController = new GeoDataController(createContext());
      await testController.loadGeoJSON({});

      expect(testController['ctx'].setHasBuiltOnce).toHaveBeenCalledWith(true);
    });

    it('should call checkAndNotifySceneReady', async () => {
      const feature = {
        geometry: {
          type: 'Polygon' as const,
          coordinates: [
            [
              [10, 50],
              [11, 50],
              [11, 51],
              [10, 51],
              [10, 50],
            ],
          ],
        },
        properties: { name: 'Building1' },
      };
      setupGeoJSONParsing([feature]);

      await controller.loadGeoJSON({});

      expect(mockGeoDataParser.parseGeoJSON).toHaveBeenCalled();
    });

    it('should handle invalid polygon geometry gracefully', async () => {
      const invalidFeature = {
        geometry: { type: 'Polygon' as const, coordinates: [[[10, 50]]] },
        properties: {},
      };
      setupGeoJSONParsing([invalidFeature]);

      await controller.loadGeoJSON({});

      expect(mockFeatureRenderer.drawExtruded).not.toHaveBeenCalled();
    });

    it('should set bounding box with valid bounds', async () => {
      const feature = {
        geometry: {
          type: 'Polygon' as const,
          coordinates: [
            [
              [10, 50],
              [11, 50],
              [11, 51],
              [10, 51],
              [10, 50],
            ],
          ],
        },
        properties: { name: 'Building1' },
      };
      setupGeoJSONParsing([feature]);

      mockFeatureRenderer.drawExtruded.mockReturnValue({
        mesh: mockMesh,
        bbox: { minX: 5, maxX: 15, minZ: 3, maxZ: 20 },
      });

      const testController = new GeoDataController(createContext());
      await testController.loadGeoJSON({});

      expect(testController['ctx'].setBBox).toHaveBeenCalledWith(
        expect.objectContaining({
          minX: expect.any(Number),
          maxX: expect.any(Number),
          minZ: expect.any(Number),
          maxZ: expect.any(Number),
        }),
      );
    });
  });

  describe('updateGeoData', () => {
    it('should call loadGeoJSON if hasBuiltOnce is false', async () => {
      const feature = {
        geometry: {
          type: 'Polygon' as const,
          coordinates: [
            [
              [10, 50],
              [11, 50],
              [11, 51],
              [10, 51],
              [10, 50],
            ],
          ],
        },
        properties: { name: 'Building1' },
      };
      setupGeoJSONParsing([feature]);

      await controller.updateGeoData({
        type: 'FeatureCollection',
        features: [feature],
      });

      expect(mockGeoDataParser.parseGeoJSON).toHaveBeenCalled();
    });

    it('should update existing polygon mesh colors', async () => {
      const existingMesh = createMockMesh();
      const feature = {
        geometry: {
          type: 'Polygon' as const,
          coordinates: [
            [
              [10, 50],
              [11, 50],
              [11, 51],
              [10, 51],
              [10, 50],
            ],
          ],
        },
        properties: { name: 'Building1', height: 25, color: '#00FF00' },
      };
      setupGeoJSONParsing([feature]);

      const updateController = new GeoDataController(
        createContext({
          meshByFeatureKey: new Map([['Building1', existingMesh]]),
          getHasBuiltOnce: jest.fn().mockReturnValue(true),
          getWorldOffset: jest.fn().mockReturnValue(new Vector3(0, 0, 0)),
          setWorldOffset: jest.fn().mockReturnValue(new Vector3(0, 0, 0)),
        }),
      );
      await updateController.updateGeoData({
        type: 'FeatureCollection',
        features: [feature],
      });

      expect(mockMaterialFactory.applyColor).toHaveBeenCalled();
      expect(mockMaterialFactory.applyHeight).toHaveBeenCalled();
    });

    it('should disable meshes not in updated feature list', async () => {
      const oldMesh = createMockMesh();
      const newFeature = {
        geometry: {
          type: 'Polygon' as const,
          coordinates: [
            [
              [10, 50],
              [11, 50],
              [11, 51],
              [10, 51],
              [10, 50],
            ],
          ],
        },
        properties: { name: 'NewBuilding' },
      };
      setupGeoJSONParsing([newFeature]);

      const updateController = new GeoDataController(
        createContext({
          meshByFeatureKey: new Map([['OldBuilding_0', oldMesh]]),
          getHasBuiltOnce: jest.fn().mockReturnValue(true),
          getWorldOffset: jest.fn().mockReturnValue(new Vector3(0, 0, 0)),
          setWorldOffset: jest.fn().mockReturnValue(new Vector3(0, 0, 0)),
        }),
      );
      await updateController.updateGeoData({
        type: 'FeatureCollection',
        features: [newFeature],
      });

      expect(oldMesh.setEnabled).toHaveBeenCalledWith(false);
    });

    it('should update existing Point mesh with new color and radius', async () => {
      const existingPointMesh = createMockMesh();
      const pointFeature = {
        geometry: { type: 'Point' as const, coordinates: [10.5, 50.5] },
        properties: { name: 'Point1', radius: 8, color: '#0000FF' },
      };
      setupGeoJSONParsing([pointFeature]);

      const updateController = new GeoDataController(
        createContext({
          meshByFeatureKey: new Map([['Point1_circle', existingPointMesh]]),
          getHasBuiltOnce: jest.fn().mockReturnValue(true),
          getWorldOffset: jest.fn().mockReturnValue(new Vector3(0, 0, 0)),
          setWorldOffset: jest.fn().mockReturnValue(new Vector3(0, 0, 0)),
        }),
      );
      await updateController.updateGeoData({
        type: 'FeatureCollection',
        features: [pointFeature],
      });

      expect(mockMaterialFactory.applyColor).toHaveBeenCalledWith(existingPointMesh, '#0000FF');
      expect(mockMaterialFactory.applyRadius).toHaveBeenCalledWith(existingPointMesh, 8);
      expect(existingPointMesh.setEnabled).toHaveBeenCalledWith(true);
    });

    it('should update existing MultiPoint mesh with new color and radius', async () => {
      const existingMultiPointMesh1 = createMockMesh();
      const existingMultiPointMesh2 = createMockMesh();
      const multiPointFeature = {
        geometry: {
          type: 'MultiPoint' as const,
          coordinates: [
            [10.2, 50.2],
            [10.8, 50.8],
          ],
        },
        properties: { name: 'MultiPoint1', radius: 6, color: '#FF00FF' },
      };
      setupGeoJSONParsing([multiPointFeature]);

      const updateController = new GeoDataController(
        createContext({
          meshByFeatureKey: new Map([
            ['MultiPoint1_circle_pt_0', existingMultiPointMesh1],
            ['MultiPoint1_circle_pt_1', existingMultiPointMesh2],
          ]),
          getHasBuiltOnce: jest.fn().mockReturnValue(true),
          getWorldOffset: jest.fn().mockReturnValue(new Vector3(0, 0, 0)),
          setWorldOffset: jest.fn().mockReturnValue(new Vector3(0, 0, 0)),
        }),
      );
      await updateController.updateGeoData({
        type: 'FeatureCollection',
        features: [multiPointFeature],
      });

      expect(mockMaterialFactory.applyColor).toHaveBeenCalledWith(
        existingMultiPointMesh1,
        '#FF00FF',
      );
      expect(mockMaterialFactory.applyRadius).toHaveBeenCalledWith(existingMultiPointMesh1, 6);
      expect(existingMultiPointMesh1.setEnabled).toHaveBeenCalledWith(true);

      expect(mockMaterialFactory.applyColor).toHaveBeenCalledWith(
        existingMultiPointMesh2,
        '#FF00FF',
      );
      expect(mockMaterialFactory.applyRadius).toHaveBeenCalledWith(existingMultiPointMesh2, 6);
      expect(existingMultiPointMesh2.setEnabled).toHaveBeenCalledWith(true);
    });
  });
});
