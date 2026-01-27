// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '../../setup-babylon-mocks';
import { Vector3, Mesh, Camera } from '@babylonjs/core';
import CullingManager from '../../../../../src/xr/core/performance/CullingManager';

describe('CullingManager', () => {
  let cullingManager: CullingManager;
  let mockCamera: Camera;
  let mockMesh: Mesh;

  beforeEach(() => {
    jest.clearAllMocks();
    cullingManager = new CullingManager();

    mockCamera = {
      position: new Vector3(0, 0, 0),
    } as Camera;

    mockMesh = {
      setEnabled: jest.fn(),
      getBoundingInfo: jest.fn().mockReturnValue({
        boundingSphere: {
          center: new Vector3(0, 0, 0),
        },
      }),
    } as unknown as Mesh;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('constructor', () => {
    it('should create instance with default culling distance', () => {
      const manager = new CullingManager();

      expect(manager).toBeDefined();
      expect(manager.getCullingDistance()).toBe(2000);
    });

    it('should create instance with custom culling distance', () => {
      const manager = new CullingManager(5000);

      expect(manager).toBeDefined();
      expect(manager.getCullingDistance()).toBe(5000);
    });

    it('should initialize with empty visibility stats', () => {
      const manager = new CullingManager();
      const stats = manager.getVisibilityStats();

      expect(stats.visible).toBe(0);
      expect(stats.culled).toBe(0);
    });

    it('should accept zero culling distance', () => {
      const manager = new CullingManager(0);

      expect(manager.getCullingDistance()).toBe(0);
    });

    it('should accept negative culling distance', () => {
      const manager = new CullingManager(-100);

      expect(manager.getCullingDistance()).toBe(-100);
    });
  });

  describe('registerMesh', () => {
    it('should register mesh without custom culling center', () => {
      cullingManager.registerMesh(mockMesh);
      const stats = cullingManager.getVisibilityStats();

      expect(stats.visible).toBe(1);
      expect(stats.culled).toBe(0);
    });

    it('should register mesh with custom culling center', () => {
      const customCenter = new Vector3(100, 200, 300);
      cullingManager.registerMesh(mockMesh, customCenter);
      const stats = cullingManager.getVisibilityStats();

      expect(stats.visible).toBe(1);
      expect(mockMesh.getBoundingInfo).not.toHaveBeenCalled();
    });

    it('should use bounding sphere center when no custom center provided', () => {
      cullingManager.registerMesh(mockMesh);

      expect(mockMesh.getBoundingInfo).toHaveBeenCalled();
    });

    it('should not register same mesh twice', () => {
      cullingManager.registerMesh(mockMesh);
      cullingManager.registerMesh(mockMesh);
      const stats = cullingManager.getVisibilityStats();

      expect(stats.visible).toBe(1);
    });

    it('should register multiple different meshes', () => {
      const mesh2 = {
        setEnabled: jest.fn(),
        getBoundingInfo: jest.fn().mockReturnValue({
          boundingSphere: { center: new Vector3(10, 10, 10) },
        }),
      } as unknown as Mesh;

      cullingManager.registerMesh(mockMesh);
      cullingManager.registerMesh(mesh2);
      const stats = cullingManager.getVisibilityStats();

      expect(stats.visible).toBe(2);
    });

    it('should set initial visibility to true', () => {
      cullingManager.registerMesh(mockMesh);
      const stats = cullingManager.getVisibilityStats();

      expect(stats.visible).toBe(1);
      expect(stats.culled).toBe(0);
    });

    it('should clone custom culling center', () => {
      const customCenter = new Vector3(50, 50, 50);
      const cloneSpy = jest.spyOn(customCenter, 'clone');

      cullingManager.registerMesh(mockMesh, customCenter);

      expect(cloneSpy).toHaveBeenCalled();
    });

    it('should clone bounding sphere center', () => {
      const center = new Vector3(25, 25, 25);
      const cloneSpy = jest.spyOn(center, 'clone');

      mockMesh.getBoundingInfo = jest.fn().mockReturnValue({
        boundingSphere: { center },
      });

      cullingManager.registerMesh(mockMesh);

      expect(cloneSpy).toHaveBeenCalled();
    });
  });

  describe('unregisterMesh', () => {
    it('should unregister existing mesh', () => {
      cullingManager.registerMesh(mockMesh);
      cullingManager.unregisterMesh(mockMesh);
      const stats = cullingManager.getVisibilityStats();

      expect(stats.visible).toBe(0);
      expect(stats.culled).toBe(0);
    });

    it('should handle unregistering non-existent mesh', () => {
      expect(() => cullingManager.unregisterMesh(mockMesh)).not.toThrow();
    });

    it('should remove mesh from visibility map', () => {
      cullingManager.registerMesh(mockMesh);
      cullingManager.unregisterMesh(mockMesh);
      const stats = cullingManager.getVisibilityStats();

      expect(stats.visible).toBe(0);
    });

    it('should only unregister specified mesh', () => {
      const mesh2 = {
        setEnabled: jest.fn(),
        getBoundingInfo: jest.fn().mockReturnValue({
          boundingSphere: { center: new Vector3(10, 10, 10) },
        }),
      } as unknown as Mesh;

      cullingManager.registerMesh(mockMesh);
      cullingManager.registerMesh(mesh2);
      cullingManager.unregisterMesh(mockMesh);
      const stats = cullingManager.getVisibilityStats();

      expect(stats.visible).toBe(1);
    });

    it('should handle unregistering same mesh multiple times', () => {
      cullingManager.registerMesh(mockMesh);
      cullingManager.unregisterMesh(mockMesh);
      cullingManager.unregisterMesh(mockMesh);
      const stats = cullingManager.getVisibilityStats();

      expect(stats.visible).toBe(0);
    });
  });

  describe('update', () => {
    it('should not update on every frame', () => {
      cullingManager.registerMesh(mockMesh);
      cullingManager.update(mockCamera);

      expect(mockMesh.setEnabled).not.toHaveBeenCalled();
    });

    it('should update after updateInterval frames', () => {
      mockCamera.position = new Vector3(3000, 0, 0);
      cullingManager.registerMesh(mockMesh);

      for (let i = 0; i < 10; i++) {
        cullingManager.update(mockCamera);
      }

      expect(mockMesh.setEnabled).toHaveBeenCalled();
    });

    it('should cull mesh beyond culling distance', () => {
      mockCamera.position = new Vector3(3000, 0, 0);
      cullingManager.registerMesh(mockMesh);

      for (let i = 0; i < 10; i++) {
        cullingManager.update(mockCamera);
      }

      expect(mockMesh.setEnabled).toHaveBeenCalledWith(false);
    });

    it('should show mesh within culling distance', () => {
      mockCamera.position = new Vector3(100, 0, 0);
      cullingManager.registerMesh(mockMesh);

      for (let i = 0; i < 10; i++) {
        cullingManager.update(mockCamera);
      }

      expect(mockMesh.setEnabled).not.toHaveBeenCalled();
    });

    it('should handle camera without position', () => {
      const invalidCamera = {} as Camera;
      cullingManager.registerMesh(mockMesh);

      expect(() => {
        for (let i = 0; i < 10; i++) {
          cullingManager.update(invalidCamera);
        }
      }).not.toThrow();
    });

    it('should skip update if camera position unchanged', () => {
      cullingManager.registerMesh(mockMesh);

      for (let i = 0; i < 50; i++) {
        cullingManager.update(mockCamera);
      }

      expect(mockMesh.setEnabled).not.toHaveBeenCalled();
    });

    it('should update when camera moves significantly', () => {
      mockCamera.position = new Vector3(0, 0, 0);
      cullingManager.registerMesh(mockMesh);

      for (let i = 0; i < 10; i++) {
        cullingManager.update(mockCamera);
      }

      mockCamera.position = new Vector3(3000, 0, 0);

      for (let i = 0; i < 10; i++) {
        cullingManager.update(mockCamera);
      }

      expect(mockMesh.setEnabled).toHaveBeenCalledWith(false);
    });

    it('should handle null or undefined meshes', () => {
      cullingManager.registerMesh(mockMesh);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      cullingManager['meshes'].push(null as any);

      expect(() => {
        for (let i = 0; i < 10; i++) {
          cullingManager.update(mockCamera);
        }
      }).not.toThrow();
    });

    it('should handle mesh without culling center', () => {
      cullingManager.registerMesh(mockMesh);
      cullingManager['meshCullingCenters'].delete(mockMesh);

      expect(() => {
        for (let i = 0; i < 10; i++) {
          cullingManager.update(mockCamera);
        }
      }).not.toThrow();
    });

    it('should update visibility map when mesh is culled', () => {
      mockCamera.position = new Vector3(3000, 0, 0);
      cullingManager.registerMesh(mockMesh);

      for (let i = 0; i < 10; i++) {
        cullingManager.update(mockCamera);
      }

      const stats = cullingManager.getVisibilityStats();
      expect(stats.culled).toBe(1);
      expect(stats.visible).toBe(0);
    });

    it('should only call setEnabled when visibility changes', () => {
      mockCamera.position = new Vector3(100, 0, 0);
      cullingManager.registerMesh(mockMesh);

      for (let i = 0; i < 30; i++) {
        cullingManager.update(mockCamera);
      }

      expect(mockMesh.setEnabled).not.toHaveBeenCalled();
    });

    it('should clone camera position for tracking', () => {
      mockCamera.position = new Vector3(10, 0, 0);
      const cloneSpy = jest.spyOn(mockCamera.position, 'clone');

      for (let i = 0; i < 10; i++) {
        cullingManager.update(mockCamera);
      }

      expect(cloneSpy).toHaveBeenCalled();
    });
  });

  describe('setCullingDistance', () => {
    it('should update culling distance', () => {
      cullingManager.setCullingDistance(5000);

      expect(cullingManager.getCullingDistance()).toBe(5000);
    });

    it('should reset frame count', () => {
      for (let i = 0; i < 50; i++) {
        cullingManager.update(mockCamera);
      }

      cullingManager.setCullingDistance(3000);
      cullingManager.registerMesh(mockMesh);

      expect(() => cullingManager.update(mockCamera)).not.toThrow();
    });

    it('should accept zero distance', () => {
      cullingManager.setCullingDistance(0);

      expect(cullingManager.getCullingDistance()).toBe(0);
    });

    it('should accept negative distance', () => {
      cullingManager.setCullingDistance(-500);

      expect(cullingManager.getCullingDistance()).toBe(-500);
    });

    it('should allow multiple updates', () => {
      cullingManager.setCullingDistance(1000);
      cullingManager.setCullingDistance(2000);
      cullingManager.setCullingDistance(3000);

      expect(cullingManager.getCullingDistance()).toBe(3000);
    });
  });

  describe('translateCullingCenters', () => {
    it('should translate all culling centers', () => {
      const initialCenter = new Vector3(100, 100, 100);
      cullingManager.registerMesh(mockMesh, initialCenter);

      const offset = new Vector3(50, 50, 50);
      cullingManager.translateCullingCenters(offset);

      const updatedCenter = cullingManager['meshCullingCenters'].get(mockMesh);
      expect(updatedCenter?.x).toBeCloseTo(150);
      expect(updatedCenter?.y).toBeCloseTo(150);
      expect(updatedCenter?.z).toBeCloseTo(150);
    });

    it('should handle zero offset', () => {
      const initialCenter = new Vector3(100, 100, 100);
      cullingManager.registerMesh(mockMesh, initialCenter);

      const offset = new Vector3(0, 0, 0);
      cullingManager.translateCullingCenters(offset);

      const updatedCenter = cullingManager['meshCullingCenters'].get(mockMesh);
      expect(updatedCenter?.x).toBeCloseTo(100);
    });

    it('should handle null offset', () => {
      cullingManager.registerMesh(mockMesh);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      expect(() => cullingManager.translateCullingCenters(null as any)).not.toThrow();
    });

    it('should handle undefined offset', () => {
      cullingManager.registerMesh(mockMesh);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      expect(() => cullingManager.translateCullingCenters(undefined as any)).not.toThrow();
    });

    it('should reset frame count', () => {
      cullingManager.registerMesh(mockMesh);

      for (let i = 0; i < 50; i++) {
        cullingManager.update(mockCamera);
      }

      cullingManager.translateCullingCenters(new Vector3(10, 10, 10));

      expect(() => cullingManager.update(mockCamera)).not.toThrow();
    });

    it('should handle negative offsets', () => {
      const initialCenter = new Vector3(100, 100, 100);
      cullingManager.registerMesh(mockMesh, initialCenter);

      const offset = new Vector3(-50, -50, -50);
      cullingManager.translateCullingCenters(offset);

      const updatedCenter = cullingManager['meshCullingCenters'].get(mockMesh);
      expect(updatedCenter?.x).toBeCloseTo(50);
      expect(updatedCenter?.y).toBeCloseTo(50);
      expect(updatedCenter?.z).toBeCloseTo(50);
    });

    it('should translate multiple mesh centers', () => {
      const mesh2 = {
        setEnabled: jest.fn(),
        getBoundingInfo: jest.fn().mockReturnValue({
          boundingSphere: { center: new Vector3(200, 200, 200) },
        }),
      } as unknown as Mesh;

      cullingManager.registerMesh(mockMesh, new Vector3(100, 100, 100));
      cullingManager.registerMesh(mesh2, new Vector3(200, 200, 200));

      const offset = new Vector3(50, 50, 50);
      cullingManager.translateCullingCenters(offset);

      const center1 = cullingManager['meshCullingCenters'].get(mockMesh);
      const center2 = cullingManager['meshCullingCenters'].get(mesh2);

      expect(center1?.x).toBeCloseTo(150);
      expect(center2?.x).toBeCloseTo(250);
    });

    it('should handle mesh with null center', () => {
      cullingManager.registerMesh(mockMesh);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      cullingManager['meshCullingCenters'].set(mockMesh, null as any);

      expect(() => cullingManager.translateCullingCenters(new Vector3(10, 10, 10))).not.toThrow();
    });
  });

  describe('getCullingDistance', () => {
    it('should return default distance', () => {
      expect(cullingManager.getCullingDistance()).toBe(2000);
    });

    it('should return custom distance', () => {
      const manager = new CullingManager(7500);

      expect(manager.getCullingDistance()).toBe(7500);
    });

    it('should return updated distance', () => {
      cullingManager.setCullingDistance(4000);

      expect(cullingManager.getCullingDistance()).toBe(4000);
    });
  });

  describe('getVisibilityStats', () => {
    it('should return zero stats for empty manager', () => {
      const stats = cullingManager.getVisibilityStats();

      expect(stats.visible).toBe(0);
      expect(stats.culled).toBe(0);
    });

    it('should count visible meshes', () => {
      cullingManager.registerMesh(mockMesh);
      const stats = cullingManager.getVisibilityStats();

      expect(stats.visible).toBe(1);
      expect(stats.culled).toBe(0);
    });

    it('should count culled meshes', () => {
      mockCamera.position = new Vector3(3000, 0, 0);
      cullingManager.registerMesh(mockMesh);

      for (let i = 0; i < 10; i++) {
        cullingManager.update(mockCamera);
      }

      const stats = cullingManager.getVisibilityStats();
      expect(stats.culled).toBe(1);
      expect(stats.visible).toBe(0);
    });

    it('should count multiple visible meshes', () => {
      const mesh2 = {
        setEnabled: jest.fn(),
        getBoundingInfo: jest.fn().mockReturnValue({
          boundingSphere: { center: new Vector3(100, 100, 100) },
        }),
      } as unknown as Mesh;

      cullingManager.registerMesh(mockMesh);
      cullingManager.registerMesh(mesh2);
      const stats = cullingManager.getVisibilityStats();

      expect(stats.visible).toBe(2);
    });

    it('should count mixed visibility states', () => {
      const mesh2 = {
        setEnabled: jest.fn(),
        getBoundingInfo: jest.fn().mockReturnValue({
          boundingSphere: { center: new Vector3(5000, 0, 0) },
        }),
      } as unknown as Mesh;

      mockCamera.position = new Vector3(0, 0, 0);
      cullingManager.registerMesh(mockMesh, new Vector3(100, 0, 0));
      cullingManager.registerMesh(mesh2, new Vector3(5000, 0, 0));

      for (let i = 0; i < 10; i++) {
        cullingManager.update(mockCamera);
      }

      const stats = cullingManager.getVisibilityStats();
      expect(stats.visible).toBe(1);
      expect(stats.culled).toBe(1);
    });

    it('should return new object each time', () => {
      const stats1 = cullingManager.getVisibilityStats();
      const stats2 = cullingManager.getVisibilityStats();

      expect(stats1).not.toBe(stats2);
    });
  });

  describe('clear', () => {
    it('should clear all meshes', () => {
      cullingManager.registerMesh(mockMesh);
      cullingManager.clear();
      const stats = cullingManager.getVisibilityStats();

      expect(stats.visible).toBe(0);
      expect(stats.culled).toBe(0);
    });

    it('should clear visibility map', () => {
      cullingManager.registerMesh(mockMesh);
      cullingManager.clear();
      const stats = cullingManager.getVisibilityStats();

      expect(stats.visible).toBe(0);
    });

    it('should clear culling centers', () => {
      cullingManager.registerMesh(mockMesh);
      cullingManager.clear();

      expect(cullingManager['meshCullingCenters'].size).toBe(0);
    });

    it('should reset frame count', () => {
      for (let i = 0; i < 50; i++) {
        cullingManager.update(mockCamera);
      }

      cullingManager.clear();

      expect(cullingManager['frameCount']).toBe(0);
    });

    it('should allow registration after clear', () => {
      cullingManager.registerMesh(mockMesh);
      cullingManager.clear();
      cullingManager.registerMesh(mockMesh);
      const stats = cullingManager.getVisibilityStats();

      expect(stats.visible).toBe(1);
    });

    it('should handle clearing empty manager', () => {
      expect(() => cullingManager.clear()).not.toThrow();
    });

    it('should clear multiple meshes', () => {
      const mesh2 = {
        setEnabled: jest.fn(),
        getBoundingInfo: jest.fn().mockReturnValue({
          boundingSphere: { center: new Vector3(10, 10, 10) },
        }),
      } as unknown as Mesh;

      cullingManager.registerMesh(mockMesh);
      cullingManager.registerMesh(mesh2);
      cullingManager.clear();
      const stats = cullingManager.getVisibilityStats();

      expect(stats.visible).toBe(0);
    });
  });

  describe('integration', () => {
    it('should handle complete lifecycle', () => {
      cullingManager.registerMesh(mockMesh);

      for (let i = 0; i < 10; i++) {
        cullingManager.update(mockCamera);
      }

      cullingManager.unregisterMesh(mockMesh);
      const stats = cullingManager.getVisibilityStats();

      expect(stats.visible).toBe(0);
    });

    it('should handle distance change during operation', () => {
      mockCamera.position = new Vector3(2500, 0, 0);
      cullingManager.registerMesh(mockMesh);

      cullingManager.setCullingDistance(3000);

      for (let i = 0; i < 10; i++) {
        cullingManager.update(mockCamera);
      }

      expect(mockMesh.setEnabled).not.toHaveBeenCalled();
    });

    it('should handle translation and culling together', () => {
      cullingManager.registerMesh(mockMesh, new Vector3(0, 0, 0));
      cullingManager.translateCullingCenters(new Vector3(3000, 0, 0));

      mockCamera.position = new Vector3(0, 0, 0);

      for (let i = 0; i < 10; i++) {
        cullingManager.update(mockCamera);
      }

      expect(mockMesh.setEnabled).toHaveBeenCalledWith(false);
    });

    it('should maintain stats accuracy through operations', () => {
      const mesh2 = {
        setEnabled: jest.fn(),
        getBoundingInfo: jest.fn().mockReturnValue({
          boundingSphere: { center: new Vector3(100, 100, 100) },
        }),
      } as unknown as Mesh;

      cullingManager.registerMesh(mockMesh);
      cullingManager.registerMesh(mesh2);

      let stats = cullingManager.getVisibilityStats();
      expect(stats.visible).toBe(2);

      cullingManager.unregisterMesh(mockMesh);

      stats = cullingManager.getVisibilityStats();
      expect(stats.visible).toBe(1);
    });
  });

  describe('edge cases', () => {
    it('should handle very large culling distances', () => {
      const manager = new CullingManager(1000000);

      expect(manager.getCullingDistance()).toBe(1000000);
    });

    it('should handle camera at exact culling distance', () => {
      mockCamera.position = new Vector3(2000, 0, 0);
      cullingManager.registerMesh(mockMesh);

      for (let i = 0; i < 10; i++) {
        cullingManager.update(mockCamera);
      }

      expect(mockMesh.setEnabled).not.toHaveBeenCalled();
    });

    it('should handle rapid camera movement', () => {
      cullingManager.registerMesh(mockMesh);

      for (let i = 0; i < 5; i++) {
        mockCamera.position = new Vector3(i * 1000, 0, 0);
        for (let j = 0; j < 10; j++) {
          cullingManager.update(mockCamera);
        }
      }

      expect(mockMesh.setEnabled).toHaveBeenCalled();
    });

    it('should handle very small camera movements', () => {
      cullingManager.registerMesh(mockMesh);

      for (let i = 0; i < 100; i++) {
        mockCamera.position = new Vector3(i * 0.01, 0, 0);
        cullingManager.update(mockCamera);
      }

      const callCount = (mockMesh.setEnabled as jest.Mock).mock.calls.length;
      expect(callCount).toBeLessThan(10);
    });

    it('should handle mesh at origin', () => {
      cullingManager.registerMesh(mockMesh, new Vector3(0, 0, 0));
      mockCamera.position = new Vector3(0, 0, 0);

      for (let i = 0; i < 10; i++) {
        cullingManager.update(mockCamera);
      }

      expect(mockMesh.setEnabled).not.toHaveBeenCalled();
    });

    it('should handle negative coordinates', () => {
      cullingManager.registerMesh(mockMesh, new Vector3(-1000, -1000, -1000));
      mockCamera.position = new Vector3(-1000, -1000, -1000);

      for (let i = 0; i < 10; i++) {
        cullingManager.update(mockCamera);
      }

      expect(mockMesh.setEnabled).not.toHaveBeenCalled();
    });
  });

  describe('performance', () => {
    it('should handle many meshes efficiently', () => {
      const meshes: Mesh[] = [];

      for (let i = 0; i < 100; i++) {
        const mesh = {
          setEnabled: jest.fn(),
          getBoundingInfo: jest.fn().mockReturnValue({
            boundingSphere: { center: new Vector3(i * 10, 0, 0) },
          }),
        } as unknown as Mesh;

        meshes.push(mesh);
        cullingManager.registerMesh(mesh);
      }

      expect(() => {
        for (let i = 0; i < 10; i++) {
          cullingManager.update(mockCamera);
        }
      }).not.toThrow();
    });

    it('should skip unnecessary updates', () => {
      cullingManager.registerMesh(mockMesh);

      for (let i = 0; i < 9; i++) {
        cullingManager.update(mockCamera);
      }

      expect(mockMesh.setEnabled).not.toHaveBeenCalled();
    });

    it('should use frame count optimization', () => {
      cullingManager.registerMesh(mockMesh);
      mockCamera.position = new Vector3(0, 0, 0);

      for (let i = 0; i < 100; i++) {
        cullingManager.update(mockCamera);
      }

      const callCount = (mockMesh.setEnabled as jest.Mock).mock.calls.length;
      expect(callCount).toBeLessThan(10);
    });
  });

  describe('API usage verification', () => {
    it('should use Vector3 distance calculation', () => {
      cullingManager.registerMesh(mockMesh);
      mockCamera.position = new Vector3(100, 100, 100);

      for (let i = 0; i < 10; i++) {
        cullingManager.update(mockCamera);
      }

      expect(Vector3.Distance).toHaveBeenCalled();
    });

    it('should call mesh setEnabled method', () => {
      mockCamera.position = new Vector3(3000, 0, 0);
      cullingManager.registerMesh(mockMesh);

      for (let i = 0; i < 10; i++) {
        cullingManager.update(mockCamera);
      }

      expect(mockMesh.setEnabled).toHaveBeenCalled();
    });

    it('should use proper Babylon.js types', () => {
      expect(cullingManager).toBeInstanceOf(CullingManager);
      expect(mockCamera.position).toBeInstanceOf(Vector3);
    });
  });
});
