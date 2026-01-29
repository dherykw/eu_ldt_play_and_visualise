// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

import { Vector3, Mesh, Camera } from '@babylonjs/core';

export default class CullingManager {
  private meshes: Mesh[] = [];
  private readonly meshCullingCenters: Map<Mesh, Vector3> = new Map();
  private readonly visibilityMap: Map<Mesh, boolean> = new Map();
  private cullingDistance: number = 2000;
  private readonly updateInterval: number = 10;
  private frameCount: number = 0;
  private lastCameraPos: Vector3 = Vector3.Zero();

  constructor(cullingDistance: number = 2000) {
    this.cullingDistance = cullingDistance;
  }

  public registerMesh(mesh: Mesh, cullingCenter?: Vector3): void {
    if (!this.meshes.includes(mesh)) {
      this.meshes.push(mesh);
      this.visibilityMap.set(mesh, true);

      if (cullingCenter) {
        this.meshCullingCenters.set(mesh, cullingCenter.clone());
      } else {
        const boundingInfo = mesh.getBoundingInfo();
        this.meshCullingCenters.set(mesh, boundingInfo.boundingSphere.center.clone());
      }
    }
  }

  public unregisterMesh(mesh: Mesh): void {
    const idx = this.meshes.indexOf(mesh);
    if (idx !== -1) {
      this.meshes.splice(idx, 1);
      this.visibilityMap.delete(mesh);
    }
  }

  public update(camera: Camera): void {
    this.frameCount += 1;

    if (this.frameCount % this.updateInterval !== 0) {
      return;
    }

    if (!camera.position) return;

    const cameraPosChanged = Vector3.Distance(camera.position, this.lastCameraPos) > 5;
    if (!cameraPosChanged && this.frameCount > 30) {
      return;
    }

    this.lastCameraPos = camera.position.clone();

    for (const mesh of this.meshes) {
      if (!mesh) continue;

      const cullingCenter = this.meshCullingCenters.get(mesh);
      if (!cullingCenter) continue;

      const distance = Vector3.Distance(camera.position, cullingCenter);
      const shouldBeVisible = distance <= this.cullingDistance;
      const currentlyVisible = this.visibilityMap.get(mesh) ?? true;

      if (shouldBeVisible !== currentlyVisible) {
        mesh.setEnabled(shouldBeVisible);
        this.visibilityMap.set(mesh, shouldBeVisible);
      }
    }
  }

  public setCullingDistance(distance: number): void {
    this.cullingDistance = distance;
    this.frameCount = 0;
  }

  public translateCullingCenters(offset: Vector3): void {
    if (!offset || offset.lengthSquared() === 0) return;

    this.meshCullingCenters.forEach((center, mesh) => {
      if (!center || !mesh) return;
      center.addInPlace(offset);
    });

    this.frameCount = 0;
  }

  public getCullingDistance(): number {
    return this.cullingDistance;
  }

  public getVisibilityStats(): { visible: number; culled: number } {
    let visible = 0;
    let culled = 0;

    for (const isVis of this.visibilityMap.values()) {
      if (isVis) visible += 1;
      else culled += 1;
    }

    return { visible, culled };
  }

  public clear(): void {
    this.meshes = [];
    this.meshCullingCenters.clear();
    this.visibilityMap.clear();
    this.frameCount = 0;
  }
}
