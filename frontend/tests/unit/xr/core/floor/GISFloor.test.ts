// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '../../setup-babylon-mocks';
import { MeshBuilder, StandardMaterial, Scene, FresnelParameters } from '@babylonjs/core';
import { GISFloor } from '../../../../../src/xr/core/floor/GISFloor';

interface MockMesh {
  dispose: jest.Mock;
  position: { x: number; y: number; z: number };
  material: StandardMaterial | null;
  receiveShadows: boolean;
  isPickable: boolean;
}

describe('GISFloor', () => {
  let mockScene: Scene;
  let gisFloor: GISFloor;
  let mockMesh: MockMesh;

  beforeEach(() => {
    jest.clearAllMocks();

    mockMesh = {
      dispose: jest.fn(),
      position: { x: 0, y: 0, z: 0 },
      material: null,
      receiveShadows: false,
      isPickable: true,
    };

    mockScene = {
      dispose: jest.fn(),
    } as unknown as Scene;

    (MeshBuilder.CreateGround as jest.Mock).mockReturnValue(mockMesh);
    gisFloor = new GISFloor(mockScene);
  });

  describe('createBasicFloor', () => {
    it('should create a ground mesh with correct dimensions', () => {
      const mesh = gisFloor.createBasicFloor();

      expect(MeshBuilder.CreateGround).toHaveBeenCalledWith(
        'gis-floor',
        {
          width: 5000,
          height: 5000,
        },
        mockScene,
      );
      expect(mesh).not.toBeNull();
    });

    it('should set material properties correctly', () => {
      const mesh = gisFloor.createBasicFloor();

      expect(StandardMaterial).toHaveBeenCalled();
      expect(mesh.material).not.toBeNull();
    });

    it('should set receiveShadows to true', () => {
      const mesh = gisFloor.createBasicFloor();

      expect(mesh.receiveShadows).toBe(true);
    });

    it('should set position.y to -0.1', () => {
      const mesh = gisFloor.createBasicFloor();

      expect(mesh.position.y).toBe(-0.1);
    });

    it('should set isPickable to false', () => {
      const mesh = gisFloor.createBasicFloor();

      expect(mesh.isPickable).toBe(false);
    });

    it('should dispose previous mesh before creating a new one', () => {
      const firstMesh = gisFloor.createBasicFloor();
      const disposeSpy = jest.spyOn(firstMesh, 'dispose');

      gisFloor.createBasicFloor();

      expect(disposeSpy).toHaveBeenCalled();
    });

    it('should return the created mesh', () => {
      const mesh = gisFloor.createBasicFloor();

      expect(mesh).toBeDefined();
      expect(mesh.position).toBeDefined();
    });
  });

  describe('createBBoxFloor', () => {
    it('should create a ground mesh with correct bounding box dimensions', () => {
      gisFloor.createBBoxFloor(0, 100, 0, 100);

      expect(MeshBuilder.CreateGround).toHaveBeenCalledWith(
        'gis-floor-bbox',
        {
          width: 120,
          height: 120,
        },
        mockScene,
      );
    });

    it('should calculate correct width for different bounding boxes', () => {
      gisFloor.createBBoxFloor(-50, 50, 0, 100);

      expect(MeshBuilder.CreateGround).toHaveBeenCalledWith(
        'gis-floor-bbox',
        {
          width: 120,
          height: 120,
        },
        mockScene,
      );
    });

    it('should position the floor at the center of the bounding box', () => {
      const mesh = gisFloor.createBBoxFloor(0, 100, 0, 100);

      expect(mesh.position.x).toBe(50);
      expect(mesh.position.z).toBe(50);
    });

    it('should position with negative coordinates', () => {
      const mesh = gisFloor.createBBoxFloor(-100, 0, -50, 50);

      expect(mesh.position.x).toBe(-50);
      expect(mesh.position.z).toBe(0);
    });

    it('should set receiveShadows to true', () => {
      const mesh = gisFloor.createBBoxFloor(0, 100, 0, 100);

      expect(mesh.receiveShadows).toBe(true);
    });

    it('should set position.y to -0.1', () => {
      const mesh = gisFloor.createBBoxFloor(0, 100, 0, 100);

      expect(mesh.position.y).toBe(-0.1);
    });

    it('should set isPickable to false', () => {
      const mesh = gisFloor.createBBoxFloor(0, 100, 0, 100);

      expect(mesh.isPickable).toBe(false);
    });

    it('should dispose previous mesh', () => {
      const firstMesh = gisFloor.createBasicFloor();
      const disposeSpy = jest.spyOn(firstMesh, 'dispose');

      gisFloor.createBBoxFloor(0, 100, 0, 100);

      expect(disposeSpy).toHaveBeenCalled();
    });
  });

  describe('createTilesFloor', () => {
    it('should create a ground mesh with correct dimensions', () => {
      gisFloor.createTilesFloor();

      expect(MeshBuilder.CreateGround).toHaveBeenCalledWith(
        'gis-floor-tiles',
        {
          width: 3000,
          height: 3000,
        },
        mockScene,
      );
    });

    it('should set material properties correctly', () => {
      const mesh = gisFloor.createTilesFloor();

      expect(StandardMaterial).toHaveBeenCalled();
      expect(mesh.material).not.toBeNull();
    });

    it('should set receiveShadows to true', () => {
      const mesh = gisFloor.createTilesFloor();

      expect(mesh.receiveShadows).toBe(true);
    });

    it('should set position.y to -0.1', () => {
      const mesh = gisFloor.createTilesFloor();

      expect(mesh.position.y).toBe(-0.1);
    });

    it('should set isPickable to false', () => {
      const mesh = gisFloor.createTilesFloor();

      expect(mesh.isPickable).toBe(false);
    });

    it('should dispose previous mesh', () => {
      const firstMesh = gisFloor.createBasicFloor();
      const disposeSpy = jest.spyOn(firstMesh, 'dispose');

      gisFloor.createTilesFloor();

      expect(disposeSpy).toHaveBeenCalled();
    });
  });

  describe('mesh getter', () => {
    it('should return null when no mesh has been created', () => {
      expect(gisFloor.mesh).toBeNull();
    });

    it('should return the created mesh', () => {
      const createdMesh = gisFloor.createBasicFloor();

      expect(gisFloor.mesh).toBe(createdMesh);
    });

    it('should return updated mesh reference after creating new floor', () => {
      gisFloor.createBasicFloor();
      const bboxMesh = gisFloor.createBBoxFloor(0, 100, 0, 100);

      expect(gisFloor.mesh).toBe(bboxMesh);
    });
  });

  describe('dispose', () => {
    it('should dispose the mesh when called', () => {
      const mesh = gisFloor.createBasicFloor();
      const disposeSpy = jest.spyOn(mesh, 'dispose');

      gisFloor.dispose();

      expect(disposeSpy).toHaveBeenCalled();
    });

    it('should set meshRef to null after disposal', () => {
      gisFloor.createBasicFloor();
      gisFloor.dispose();

      expect(gisFloor.mesh).toBeNull();
    });

    it('should not throw error when disposing without a mesh', () => {
      expect(() => gisFloor.dispose()).not.toThrow();
    });

    it('should not throw error when disposing twice', () => {
      gisFloor.createBasicFloor();
      gisFloor.dispose();

      expect(() => gisFloor.dispose()).not.toThrow();
    });
  });

  describe('floor material properties', () => {
    it('should create material with specular color', () => {
      gisFloor.createBasicFloor();

      expect(StandardMaterial).toHaveBeenCalled();
      expect(FresnelParameters).toHaveBeenCalled();
    });

    it('should apply Fresnel parameters to material', () => {
      gisFloor.createBasicFloor();

      expect(FresnelParameters).toHaveBeenCalled();
    });

    it('should set different material for basic floor vs bbox floor', () => {
      const basicFloor = gisFloor.createBasicFloor();
      const basicMaterial = basicFloor.material;

      const bboxFloor = gisFloor.createBBoxFloor(0, 100, 0, 100);
      const bboxMaterial = bboxFloor.material;

      expect(basicMaterial).not.toBe(bboxMaterial);
    });
  });

  describe('floor mode types', () => {
    it('should support basic floor mode', () => {
      const mesh = gisFloor.createBasicFloor();
      expect(mesh).toBeDefined();
    });

    it('should support bbox floor mode', () => {
      const mesh = gisFloor.createBBoxFloor(0, 100, 0, 100);
      expect(mesh).toBeDefined();
    });

    it('should support tiles floor mode', () => {
      const mesh = gisFloor.createTilesFloor();
      expect(mesh).toBeDefined();
    });
  });

  describe('edge cases', () => {
    it('should handle bbox with zero dimensions', () => {
      gisFloor.createBBoxFloor(0, 0, 0, 0);

      expect(MeshBuilder.CreateGround).toHaveBeenCalledWith(
        'gis-floor-bbox',
        {
          width: 20,
          height: 20,
        },
        mockScene,
      );
    });

    it('should handle bbox with negative min coordinates', () => {
      const mesh = gisFloor.createBBoxFloor(-100, -50, -50, 0);

      expect(mesh.position.x).toBe(-75);
      expect(mesh.position.z).toBe(-25);
    });

    it('should calculate correct dimensions with large bbox', () => {
      gisFloor.createBBoxFloor(0, 10000, 0, 10000);

      expect(MeshBuilder.CreateGround).toHaveBeenCalledWith(
        'gis-floor-bbox',
        {
          width: 10020,
          height: 10020,
        },
        mockScene,
      );
    });
  });
});
