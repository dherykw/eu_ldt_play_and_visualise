/* eslint-disable */

import { Vector3 } from '@babylonjs/core';

export type SemanticType = 'WATER' | 'GREEN' | 'URBAN' | 'INDUSTRIAL' | 'DEFAULT';

export interface SemanticColor {
  type: SemanticType;
  base: { r: number; g: number; b: number };
  lowHeight: { r: number; g: number; b: number };
  highHeight: { r: number; g: number; b: number };
}

const SEMANTIC_COLORS: Record<SemanticType, SemanticColor> = {
  WATER: {
    type: 'WATER',
    base: { r: 0.15, g: 0.35, b: 0.55 },
    lowHeight: { r: 0.1, g: 0.25, b: 0.4 },
    highHeight: { r: 0.2, g: 0.45, b: 0.65 },
  },
  GREEN: {
    type: 'GREEN',
    base: { r: 0.25, g: 0.5, b: 0.15 },
    lowHeight: { r: 0.15, g: 0.35, b: 0.1 },
    highHeight: { r: 0.35, g: 0.65, b: 0.2 },
  },
  URBAN: {
    type: 'URBAN',
    base: { r: 0.55, g: 0.55, b: 0.55 },
    lowHeight: { r: 0.4, g: 0.4, b: 0.4 },
    highHeight: { r: 0.7, g: 0.7, b: 0.7 },
  },
  INDUSTRIAL: {
    type: 'INDUSTRIAL',
    base: { r: 0.45, g: 0.42, b: 0.38 },
    lowHeight: { r: 0.35, g: 0.32, b: 0.28 },
    highHeight: { r: 0.55, g: 0.52, b: 0.48 },
  },
  DEFAULT: {
    type: 'DEFAULT',
    base: { r: 0.35, g: 0.38, b: 0.4 },
    lowHeight: { r: 0.25, g: 0.28, b: 0.3 },
    highHeight: { r: 0.5, g: 0.53, b: 0.55 },
  },
};


interface SpatialGridCell {
  polys: Array<{ coords: Array<[number, number]>; type?: string }>;
}

export class SemanticClassifier {
  private static spatialGrid: Map<string, SpatialGridCell> | null = null;
  private static gridSize = 100; 
  private static minDist = Infinity;

  
  static classifyPoint(
    x: number,
    z: number,
    buildingPolygons: Array<{ coords: Array<[number, number]>; type?: string }>,
    searchRadius: number = 50,
  ): SemanticType {
    if (buildingPolygons.length === 0) {
      return 'DEFAULT';
    }

    
    this.minDist = Infinity;
    let typeAtClosest: SemanticType = 'DEFAULT';
    let buildingFound = false;

    
    const searchCells = this.getNearbyGridCells(x, z, searchRadius);

    
    const checkedSet = new Set<number>();
    for (const cellKey of searchCells) {
      const cell = this.spatialGrid?.get(cellKey);
      if (!cell) continue;

      for (const poly of cell.polys) {
        const polyId = buildingPolygons.indexOf(poly);
        if (checkedSet.has(polyId)) continue;
        checkedSet.add(polyId);

        const distance = this.pointToPolygonDistance(x, z, poly.coords);

        if (distance < this.minDist) {
          this.minDist = distance;

          
          if (distance < 1) {
            buildingFound = true;
            typeAtClosest = 'URBAN';
          } else if (distance < searchRadius) {
            if (!buildingFound) {
              typeAtClosest = 'URBAN';
            }
          }
        }

        
        if (buildingFound && this.minDist < 1) break;
      }

      if (buildingFound && this.minDist < 1) break;
    }

    
    if (!buildingFound && this.minDist > searchRadius) {
      return 'GREEN';
    }

    return typeAtClosest;
  }

  
  static buildSpatialGrid(
    buildingPolygons: Array<{ coords: Array<[number, number]>; type?: string }>,
  ): void {
    this.spatialGrid = new Map();

    for (const poly of buildingPolygons) {
      let minX = Infinity,
        maxX = -Infinity,
        minZ = Infinity,
        maxZ = -Infinity;

      
      for (const [x, z] of poly.coords) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minZ = Math.min(minZ, z);
        maxZ = Math.max(maxZ, z);
      }

      
      const cellMinX = Math.floor(minX / this.gridSize);
      const cellMaxX = Math.floor(maxX / this.gridSize);
      const cellMinZ = Math.floor(minZ / this.gridSize);
      const cellMaxZ = Math.floor(maxZ / this.gridSize);

      for (let cx = cellMinX; cx <= cellMaxX; cx += 1) {
        for (let cz = cellMinZ; cz <= cellMaxZ; cz += 1) {
          const key = `${cx},${cz}`;
          if (!this.spatialGrid.has(key)) {
            this.spatialGrid.set(key, { polys: [] });
          }
          this.spatialGrid.get(key)!.polys.push(poly);
        }
      }
    }
  }

  
  private static getNearbyGridCells(x: number, z: number, radius: number): string[] {
    const cells: string[] = [];
    const gridRadius = Math.ceil(radius / this.gridSize);
    const cellX = Math.floor(x / this.gridSize);
    const cellZ = Math.floor(z / this.gridSize);

    for (let dx = -gridRadius; dx <= gridRadius; dx += 1) {
      for (let dz = -gridRadius; dz <= gridRadius; dz += 1) {
        cells.push(`${cellX + dx},${cellZ + dz}`);
      }
    }

    return cells;
  }

  
  private static simplifyPolygon(
    polygon: Array<[number, number]>,
    tolerance: number = 2,
  ): Array<[number, number]> {
    if (polygon.length <= 2) return polygon;

    const dmax = { dist: 0, index: 0 };
    const end = polygon.length - 1;

    for (let i = 1; i < end; i += 1) {
      const d = this.pointToLineSegmentDistance(
        polygon[i][0],
        polygon[i][1],
        polygon[0][0],
        polygon[0][1],
        polygon[end][0],
        polygon[end][1],
      );
      if (d > dmax.dist) {
        dmax.dist = d;
        dmax.index = i;
      }
    }

    if (dmax.dist > tolerance) {
      const rec1 = this.simplifyPolygon(polygon.slice(0, dmax.index + 1), tolerance);
      const rec2 = this.simplifyPolygon(polygon.slice(dmax.index), tolerance);
      return rec1.slice(0, -1).concat(rec2);
    }

    return [polygon[0], polygon[end]];
  }

  
  private static pointToPolygonDistance(
    x: number,
    z: number,
    polygon: Array<[number, number]>,
  ): number {
    if (!polygon || polygon.length < 2) {
      return Infinity;
    }

    
    if (this.pointInPolygon(x, z, polygon)) {
      return 0;
    }

    
    let minDist = Infinity;
    for (let i = 0; i < polygon.length; i += 1) {
      const p1 = polygon[i];
      const p2 = polygon[(i + 1) % polygon.length];
      const dist = this.pointToLineSegmentDistance(x, z, p1[0], p1[1], p2[0], p2[1]);
      if (dist < minDist) {
        minDist = dist;
      }
      
      if (minDist < 0.5) break;
    }

    return minDist;
  }

  
  private static pointInPolygon(x: number, z: number, polygon: Array<[number, number]>): boolean {
    let inside = false;

    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i += 1) {
      const xi = polygon[i][0];
      const yi = polygon[i][1];
      const xj = polygon[j][0];
      const yj = polygon[j][1];

      const intersect = yi > z !== yj > z && x < ((xj - xi) * (z - yi)) / (yj - yi) + xi;
      if (intersect) inside = !inside;
    }

    return inside;
  }

  
  private static pointToLineSegmentDistance(
    px: number,
    pz: number,
    x1: number,
    z1: number,
    x2: number,
    z2: number,
  ): number {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const lengthSq = dx * dx + dz * dz;

    if (lengthSq === 0) {
      return Math.hypot(px - x1, pz - z1);
    }

    let t = ((px - x1) * dx + (pz - z1) * dz) / lengthSq;
    t = Math.max(0, Math.min(1, t));

    const projX = x1 + t * dx;
    const projZ = z1 + t * dz;

    return Math.hypot(px - projX, pz - projZ);
  }

  
  static getSemanticColor(
    type: SemanticType,
    heightNormalized: number,
  ): { r: number; g: number; b: number } {
    const semantic = SEMANTIC_COLORS[type] || SEMANTIC_COLORS.DEFAULT;

    
    const lerpFactor = Math.max(0, Math.min(1, heightNormalized * 0.5)); 

    return {
      r: semantic.lowHeight.r + (semantic.highHeight.r - semantic.lowHeight.r) * lerpFactor,
      g: semantic.lowHeight.g + (semantic.highHeight.g - semantic.lowHeight.g) * lerpFactor,
      b: semantic.lowHeight.b + (semantic.highHeight.b - semantic.lowHeight.b) * lerpFactor,
    };
  }

  
  static convertGeoJSONPolygonsToWorldSpace(
    features: Array<{ geometry?: { type?: string; coordinates?: any } }>,
    lon0: number,
    lat0: number,
    worldOffset: Vector3 | null,
  ): Array<{ coords: Array<[number, number]>; type?: string }> {
    const polygons: Array<{ coords: Array<[number, number]>; type?: string }> = [];

    for (const feature of features) {
      const geometry = (feature as any)?.geometry;
      if (!geometry || !geometry.coordinates) continue;

      const type: string | undefined = geometry.type;
      const coordinates = geometry.coordinates;

      
      const outerRings: any[] = [];
      if (type === 'Polygon') {
        if (Array.isArray(coordinates) && Array.isArray(coordinates[0])) {
          
          outerRings.push(coordinates[0]);
        }
      } else if (type === 'MultiPolygon') {
        if (Array.isArray(coordinates)) {
          for (const poly of coordinates) {
            if (Array.isArray(poly) && Array.isArray(poly[0])) {
              outerRings.push(poly[0]);
            }
          }
        }
      } else {
        
        continue;
      }

      for (const ring of outerRings) {
        if (!Array.isArray(ring) || ring.length < 3) continue;

        const convertedRing: Array<[number, number]> = [];
        for (const pt of ring) {
          if (!Array.isArray(pt) || pt.length < 2) continue;
          const lon = pt[0];
          const lat = pt[1];
          const worldPos = this.convertLonLatToWorld(lon, lat, lon0, lat0, worldOffset);
          convertedRing.push([worldPos.x, worldPos.z]);
        }

        if (convertedRing.length >= 3) {
          
          const simplified = this.simplifyPolygon(convertedRing, 5);
          if (simplified.length >= 3) {
            polygons.push({ coords: simplified, type });
          }
        }
      }
    }

    return polygons;
  }

  
  private static convertLonLatToWorld(
    lon: number,
    lat: number,
    lon0: number,
    lat0: number,
    worldOffset: Vector3 | null,
  ): Vector3 {
    const metersPerDegree = 111320;
    const cosLat = Math.cos((lat * Math.PI) / 180);
    const x = (lon - lon0) * metersPerDegree * cosLat;
    const z = (lat - lat0) * metersPerDegree;

    let result = new Vector3(x, 0, z);
    if (worldOffset) {
      result.addInPlace(worldOffset);
    }

    return result;
  }
}
