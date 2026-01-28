interface BBox {
  minLon: number;
  maxLon: number;
  minLat: number;
  maxLat: number;
}

interface TileCoord {
  x: number;
  y: number;
  z: number;
}

interface HeightmapResult {
  canvas: HTMLCanvasElement;
  heightData: Float32Array;
  width: number;
  height: number;
  metersPerPixel: number;
  bounds: BBox;
}

const TERRARIUM_TILE_SIZE = 256;
const TERRARIUM_BASE_URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium';

function lonLatToTile(lon: number, lat: number, zoom: number): TileCoord {
  const n = Math.pow(2, zoom);
  const x = Math.floor(((lon + 180) / 360) * n);
  const y = Math.floor(
    ((1 -
      Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) /
      2) *
      n,
  );
  return { x, y, z: zoom };
}

function decodeTerriumTile(imgData: ImageData): Float32Array {
  const data = imgData.data;
  const heights = new Float32Array(imgData.width * imgData.height);

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const pixelIndex = i / 4;
    heights[pixelIndex] = r * 256 + g + b / 256 - 32768;
  }

  return heights;
}

async function fetchTile(x: number, y: number, z: number): Promise<HTMLImageElement> {
  const url = `${TERRARIUM_BASE_URL}/${z}/${x}/${y}.png`;

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load tile ${z}/${x}/${y}`));

    img.src = url;
  });
}

function getTilesToCover(bbox: BBox, zoom: number): TileCoord[] {
  const topLeft = lonLatToTile(bbox.minLon, bbox.maxLat, zoom);
  const bottomRight = lonLatToTile(bbox.maxLon, bbox.minLat, zoom);

  const tiles: TileCoord[] = [];

  for (let x = topLeft.x; x <= bottomRight.x; x++) {
    for (let y = topLeft.y; y <= bottomRight.y; y++) {
      tiles.push({ x, y, z: zoom });
    }
  }

  return tiles;
}

async function assembleHeightmap(tiles: TileCoord[], bbox: BBox): Promise<HeightmapResult> {
  if (tiles.length === 0) {
    throw new Error('No tiles to assemble');
  }

  const tileImages = await Promise.all(tiles.map((t) => fetchTile(t.x, t.y, t.z)));

  const tilesHorizontal =
    Math.max(...tiles.map((t) => t.x)) - Math.min(...tiles.map((t) => t.x)) + 1;
  const tilesVertical = Math.max(...tiles.map((t) => t.y)) - Math.min(...tiles.map((t) => t.y)) + 1;

  const canvasWidth = tilesHorizontal * TERRARIUM_TILE_SIZE;
  const canvasHeight = tilesVertical * TERRARIUM_TILE_SIZE;

  const canvas = document.createElement('canvas');
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to get canvas context');
  }

  const minX = Math.min(...tiles.map((t) => t.x));
  const minY = Math.min(...tiles.map((t) => t.y));

  tiles.forEach((tile, index) => {
    const offsetX = (tile.x - minX) * TERRARIUM_TILE_SIZE;
    const offsetY = (tile.y - minY) * TERRARIUM_TILE_SIZE;
    ctx.drawImage(tileImages[index], offsetX, offsetY);
  });

  const imageData = ctx.getImageData(0, 0, canvasWidth, canvasHeight);
  const heightData = decodeTerriumTile(imageData);

  const zoom = tiles[0].z;
  const metersPerPixel =
    (40075016.686 * Math.cos((bbox.minLat * Math.PI) / 180)) / (256 * Math.pow(2, zoom));

  return {
    canvas,
    heightData,
    width: canvasWidth,
    height: canvasHeight,
    metersPerPixel,
    bounds: bbox,
  };
}

export async function getTerrainHeightmap(
  geojson: GeoJSON.FeatureCollection,
  zoom: number = 14,
): Promise<HeightmapResult> {
  let minLon = Infinity;
  let maxLon = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  const isPosition = (value: unknown): value is GeoJSON.Position =>
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === 'number' &&
    typeof value[1] === 'number';

  const collectPositions = (geometry: GeoJSON.Geometry): GeoJSON.Position[] => {
    const positions: GeoJSON.Position[] = [];

    switch (geometry.type) {
      case 'Point':
        if (isPosition(geometry.coordinates)) {
          positions.push(geometry.coordinates);
        }
        break;
      case 'MultiPoint':
      case 'LineString':
        if (Array.isArray(geometry.coordinates)) {
          for (const coord of geometry.coordinates) {
            if (isPosition(coord)) positions.push(coord);
          }
        }
        break;
      case 'MultiLineString':
      case 'Polygon':
        if (Array.isArray(geometry.coordinates)) {
          for (const line of geometry.coordinates) {
            if (!Array.isArray(line)) continue;
            for (const coord of line) {
              if (isPosition(coord)) positions.push(coord);
            }
          }
        }
        break;
      case 'MultiPolygon':
        if (Array.isArray(geometry.coordinates)) {
          for (const polygon of geometry.coordinates) {
            if (!Array.isArray(polygon)) continue;
            for (const ring of polygon) {
              if (!Array.isArray(ring)) continue;
              for (const coord of ring) {
                if (isPosition(coord)) positions.push(coord);
              }
            }
          }
        }
        break;
      case 'GeometryCollection':
        if (geometry.geometries) {
          for (const geom of geometry.geometries) {
            positions.push(...collectPositions(geom));
          }
        }
        break;
      default:
        break;
    }

    return positions;
  };

  if (geojson.features) {
    for (const feature of geojson.features) {
      if (feature.properties?.vr_ignore_bounds) continue;
      const geometry = feature.geometry;
      if (!geometry) continue;

      const flatCoords = collectPositions(geometry);
      if (flatCoords.length === 0) continue;

      for (const [lon, lat] of flatCoords) {
        minLon = Math.min(minLon, lon);
        maxLon = Math.max(maxLon, lon);
        minLat = Math.min(minLat, lat);
        maxLat = Math.max(maxLat, lat);
      }
    }
  }

  if (!isFinite(minLon) || !isFinite(minLat)) {
    throw new Error('Could not extract valid bbox from GeoJSON');
  }

  const lonPadding = (maxLon - minLon) * 0.1;
  const latPadding = (maxLat - minLat) * 0.1;

  const bbox: BBox = {
    minLon: minLon - lonPadding,
    maxLon: maxLon + lonPadding,
    minLat: minLat - latPadding,
    maxLat: maxLat + latPadding,
  };

  const tiles = getTilesToCover(bbox, zoom);

  const result = await assembleHeightmap(tiles, bbox);

  return result;
}

export type { HeightmapResult, BBox };
