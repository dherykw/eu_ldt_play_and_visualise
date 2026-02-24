// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

import {
  Color3,
  DynamicTexture,
  Mesh,
  StandardMaterial,
  VertexBuffer,
  VertexData,
} from '@babylonjs/core';
import type { Scene } from '@babylonjs/core';

export default class FeatureMaterialFactory {
  private readonly scene: Scene;
  private readonly maxTextMaterials: number;
  private readonly materialCache: Map<string, StandardMaterial> = new Map();
  private readonly textMaterialCache: Map<string, StandardMaterial> = new Map();

  constructor(scene: Scene, maxTextMaterials: number) {
    this.scene = scene;
    this.maxTextMaterials = maxTextMaterials;
  }

  public disposeBaseMaterials(): void {
    this.materialCache.forEach((mat) => {
      mat.dispose();
    });
    this.materialCache.clear();
  }

  public getOrCreateMaterial(colorHex: string): StandardMaterial {
    const key = colorHex.toLowerCase();
    const existing = this.materialCache.get(key);
    if (existing) return existing;

    const mat = new StandardMaterial(`buildingMat_${key}`, this.scene);

    const c = Color3.FromHexString(key);
    mat.diffuseColor = c.clone();
    mat.emissiveColor = c.scale(0.15);

    mat.specularColor.set(0, 0, 0);
    mat.backFaceCulling = false;

    this.materialCache.set(key, mat);
    return mat;
  }

  public getOrCreateTextMaterial(
    text: string,
    textSize: number,
    colorHex: string,
  ): StandardMaterial | null {
    const sizeKey = Math.max(8, Math.round(textSize));
    const key = `${colorHex.toLowerCase()}|${sizeKey}|${text}`;
    const existing = this.textMaterialCache.get(key);
    if (existing) return existing;

    if (this.textMaterialCache.size >= this.maxTextMaterials) return null;

    const texWidth = 512;
    const texHeight = 256;
    const texture = new DynamicTexture(
      `text-label-texture-${this.textMaterialCache.size}`,
      { width: texWidth, height: texHeight },
      this.scene,
      false,
    );
    texture.hasAlpha = true;
    texture.drawText(
      text,
      null,
      texHeight * 0.7,
      `bold ${Math.max(24, Math.round(sizeKey * 2.5))}px Inter`,
      colorHex,
      'transparent',
      true,
    );

    const mat = new StandardMaterial(`text-label-mat-${this.textMaterialCache.size}`, this.scene);
    mat.diffuseTexture = texture;
    mat.emissiveTexture = texture;
    mat.opacityTexture = texture;
    mat.disableLighting = true;
    mat.useAlphaFromDiffuseTexture = true;
    mat.backFaceCulling = false;
    mat.fogEnabled = false;
    mat.disableDepthWrite = true;

    this.textMaterialCache.set(key, mat);
    return mat;
  }

  public applyColor(mesh: Mesh, colorHex: string): void {
    mesh.material = this.getOrCreateMaterial(colorHex);
  }

  public applyHeight(mesh: Mesh, heightMeters: number): void {
    const positions = mesh.getVerticesData(VertexBuffer.PositionKind);
    const indices = mesh.getIndices();

    if (!positions || !indices || indices.length === 0) return;

    const updatedPositions = positions.slice();

    for (let i = 0; i < updatedPositions.length; i += 6) {
      updatedPositions[i + 4] = heightMeters;
    }

    mesh.updateVerticesData(VertexBuffer.PositionKind, updatedPositions, true);

    const normals: number[] = [];
    VertexData.ComputeNormals(updatedPositions, indices, normals);
    mesh.updateVerticesData(VertexBuffer.NormalKind, normals, true);
  }

  public applyRadius(mesh: Mesh, radiusMeters: number): void {
    if (!Number.isFinite(radiusMeters) || radiusMeters <= 0) return;

    const metadata = mesh.metadata ?? {};
    const baseRadius = Number(metadata.xrSphereBaseRadius);

    if (!Number.isFinite(baseRadius) || baseRadius <= 0) {
      metadata.xrSphereBaseRadius = radiusMeters;
      mesh.metadata = metadata;
      return;
    }

    const scale = radiusMeters / baseRadius;
    mesh.scaling.setAll(scale);
    metadata.xrSphereRadius = radiusMeters;
    mesh.metadata = metadata;
  }
}
