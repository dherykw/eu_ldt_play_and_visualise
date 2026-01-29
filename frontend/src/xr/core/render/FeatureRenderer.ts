// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

import { Mesh, MeshBuilder, Vector3, VertexData, TransformNode } from '@babylonjs/core';
import type { Scene } from '@babylonjs/core';
import type { BBox, GeoJSONMultiPolygon, GeoJSONPosition } from '../geo/GeoTypes';
import type CullingManager from '../performance/CullingManager';
import FeatureMaterialFactory from './FeatureMaterialFactory';

export type ExtrudeResult = { mesh: Mesh; center: Vector3; bbox: BBox } | null;

type ToWorldFn = (lon: number, lat: number, lon0: number, lat0: number) => Vector3;
type GetWorldOffsetFn = () => Vector3 | null;
type SampleTerrainFn = (lon: number, lat: number) => number;

export default class FeatureRenderer {
  private readonly scene: Scene;
  private readonly contentRoot: TransformNode | null;
  private readonly materialFactory: FeatureMaterialFactory;
  private readonly cullingManager: CullingManager;
  private readonly obstacleMeshes: Mesh[];
  private readonly toWorld: ToWorldFn;
  private readonly getWorldOffset: GetWorldOffsetFn;
  private readonly sampleTerrainScaled: SampleTerrainFn;
  private readonly textElevationBoost: number;
  private readonly textSizeScale: number;

  constructor(options: {
    scene: Scene;
    contentRoot: TransformNode | null;
    materialFactory: FeatureMaterialFactory;
    cullingManager: CullingManager;
    obstacleMeshes: Mesh[];
    toWorld: ToWorldFn;
    getWorldOffset: GetWorldOffsetFn;
    sampleTerrainScaled: SampleTerrainFn;
    textElevationBoost: number;
    textSizeScale: number;
  }) {
    this.scene = options.scene;
    this.contentRoot = options.contentRoot;
    this.materialFactory = options.materialFactory;
    this.cullingManager = options.cullingManager;
    this.obstacleMeshes = options.obstacleMeshes;
    this.toWorld = options.toWorld;
    this.getWorldOffset = options.getWorldOffset;
    this.sampleTerrainScaled = options.sampleTerrainScaled;
    this.textElevationBoost = options.textElevationBoost;
    this.textSizeScale = options.textSizeScale;
  }

  public drawPointSphere(
    coord: GeoJSONPosition,
    lon0: number,
    lat0: number,
    radiusMeters: number,
    elevationMeters: number,
    colorHex: string,
  ): Mesh | null {
    if (!Array.isArray(coord) || coord.length < 2) return null;

    const point = this.getWorldPoint(coord[0], coord[1], lon0, lat0);
    if (!point) return null;

    const baseY = this.sampleTerrainScaled(coord[0], coord[1]);
    const y = baseY + Math.max(0.01, radiusMeters) + Math.max(0, elevationMeters);

    const sphere = MeshBuilder.CreateSphere(
      'circle-point',
      { diameter: Math.max(0.01, radiusMeters * 2), segments: 16 },
      this.scene,
    );
    if (this.contentRoot) {
      sphere.parent = this.contentRoot;
    }
    sphere.position.set(point.x, y, point.z);
    sphere.material = this.materialFactory.getOrCreateMaterial(colorHex);

    const metadata = sphere.metadata ?? {};
    metadata.xrSphereBaseRadius = radiusMeters;
    metadata.xrSphereRadius = radiusMeters;
    sphere.metadata = metadata;

    this.obstacleMeshes.push(sphere);
    this.cullingManager.registerMesh(sphere, sphere.position.clone());

    return sphere;
  }

  public drawTextBillboard(
    coord: GeoJSONPosition,
    lon0: number,
    lat0: number,
    text: string,
    textSize: number,
    elevationMeters: number,
    colorHex: string,
  ): Mesh | null {
    if (!Array.isArray(coord) || coord.length < 2) return null;

    const point = this.getWorldPoint(coord[0], coord[1], lon0, lat0);
    if (!point) return null;

    const baseY = this.sampleTerrainScaled(coord[0], coord[1]);
    const y = baseY + Math.max(0, elevationMeters) + this.textElevationBoost;

    const sizeScale = Math.max(1, textSize / 32) * this.textSizeScale;
    const width = Math.max(2.5, text.length * 0.5) * sizeScale;
    const height = Math.max(0.6, width * 0.4);

    const mat = this.materialFactory.getOrCreateTextMaterial(text, textSize, colorHex);
    if (!mat) return null;

    const plane = MeshBuilder.CreatePlane('text-label', { width, height }, this.scene);
    if (this.contentRoot) {
      plane.parent = this.contentRoot;
    }
    plane.position.set(point.x, y + height * 0.5, point.z);
    plane.billboardMode = Mesh.BILLBOARDMODE_Y;
    plane.renderingGroupId = 2;
    plane.alwaysSelectAsActiveMesh = true;
    plane.isPickable = false;
    plane.material = mat;

    this.obstacleMeshes.push(plane);
    this.cullingManager.registerMesh(plane, plane.position.clone());

    return plane;
  }

  public drawExtruded(
    coords: GeoJSONMultiPolygon,
    lon0: number,
    lat0: number,
    height: number,
    colorHex: string,
  ): ExtrudeResult {
    const ring = coords[0]?.[0];
    if (!Array.isArray(ring) || ring.length < 3) return null;

    const worldPoints = this.collectWorldPoints(ring, lon0, lat0);
    if (!worldPoints) return null;

    const { pts, bbox } = worldPoints;
    const center = this.computeCenter(pts);
    const baseY = this.computeBaseY(ring, lon0, lat0);

    const { positions, indices } = this.buildExtrudedGeometry(pts, baseY, height);
    const mesh = this.buildExtrudedMesh(positions, indices, colorHex);

    if (this.contentRoot) {
      mesh.parent = this.contentRoot;
    }

    this.obstacleMeshes.push(mesh);
    this.cullingManager.registerMesh(mesh, center);

    return { mesh, center, bbox };
  }

  private collectWorldPoints(
    ring: GeoJSONPosition[],
    lon0: number,
    lat0: number,
  ): { pts: Vector3[]; bbox: BBox } | null {
    let minX = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let minZ = Number.POSITIVE_INFINITY;
    let maxZ = Number.NEGATIVE_INFINITY;

    const pts: Vector3[] = [];

    for (const coord of ring) {
      if (!Array.isArray(coord) || coord.length < 2) continue;
      const point = this.getWorldPoint(coord[0], coord[1], lon0, lat0, false);
      if (!point) continue;

      pts.push(point);
      minX = Math.min(minX, point.x);
      maxX = Math.max(maxX, point.x);
      minZ = Math.min(minZ, point.z);
      maxZ = Math.max(maxZ, point.z);
    }

    if (pts.length < 3) return null;

    return { pts, bbox: { minX, maxX, minZ, maxZ } };
  }

  private computeCenter(pts: Vector3[]): Vector3 {
    let cx = 0;
    let cz = 0;
    for (const pt of pts) {
      cx += pt.x;
      cz += pt.z;
    }
    return new Vector3(cx / pts.length, 0, cz / pts.length);
  }

  private computeBaseY(ring: GeoJSONPosition[], lon0: number, lat0: number): number {
    let lonSum = 0;
    let latSum = 0;
    let count = 0;
    for (const coord of ring) {
      if (!Array.isArray(coord) || coord.length < 2) continue;
      lonSum += coord[0];
      latSum += coord[1];
      count += 1;
    }
    const lonC = count > 0 ? lonSum / count : lon0;
    const latC = count > 0 ? latSum / count : lat0;
    return this.sampleTerrainScaled(lonC, latC);
  }

  private buildExtrudedGeometry(
    pts: Vector3[],
    baseY: number,
    height: number,
  ): { positions: number[]; indices: number[] } {
    const positions: number[] = [];
    const indices: number[] = [];

    for (const point of pts) {
      positions.push(point.x, baseY, point.z, point.x, baseY + height, point.z);
    }

    const n = pts.length;
    for (const i of pts.keys()) {
      const nextIndex = (i + 1) % n;
      const i0 = i * 2;
      const i1 = nextIndex * 2;
      indices.push(i0, i1, i1 + 1, i0, i1 + 1, i0 + 1);
    }

    return { positions, indices };
  }

  private buildExtrudedMesh(positions: number[], indices: number[], colorHex: string): Mesh {
    const mesh = new Mesh('building', this.scene);
    const vertexData = new VertexData();
    vertexData.positions = positions;
    vertexData.indices = indices;
    vertexData.normals = [];
    VertexData.ComputeNormals(positions, indices, vertexData.normals);
    vertexData.applyToMesh(mesh, true);
    mesh.material = this.materialFactory.getOrCreateMaterial(colorHex);
    return mesh;
  }

  private getWorldPoint(
    lon: number,
    lat: number,
    lon0: number,
    lat0: number,
    checkFinite: boolean = true,
  ): Vector3 | null {
    const raw = this.toWorld(lon, lat, lon0, lat0);
    const offset = this.getWorldOffset();
    const point = offset ? raw.add(offset) : raw;
    if (checkFinite) {
      if (!Number.isFinite(point.x) || !Number.isFinite(point.z)) return null;
    } else if (Number.isNaN(point.x) || Number.isNaN(point.z)) {
      return null;
    }
    return point;
  }
}
