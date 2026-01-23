/* eslint-disable */

import {
  DynamicTexture,
  MeshBuilder,
  StandardMaterial,
  Color3,
  Scene,
  Vector3,
  Mesh,
  Texture,
  Material,
} from '@babylonjs/core';
import maplibregl from 'maplibre-gl';
import type { StyleSpecification } from 'maplibre-gl';

type LonLatBounds = { minLon: number; minLat: number; maxLon: number; maxLat: number };

type TileXYZ = { x: number; y: number; z: number };

export interface MapTilesOverlayOptions {
  scene: Scene;
  style: string | StyleSpecification;
  bounds: LonLatBounds;
  worldCenterXZ: { x: number; z: number };
  worldSizeMeters: { width: number; height: number };
  y?: number;
  maxTextureSizePx?: number;
  tileSizePx?: number;
  maxTilesPerAxis?: number;
  debugLabel?: string;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lonToMercatorX01(lon: number): number {
  return (lon + 180) / 360;
}

function latToMercatorY01(lat: number): number {
  const rad = (lat * Math.PI) / 180;
  const y = Math.log(Math.tan(Math.PI / 4 + rad / 2));
  // WebMercator normalized: y = (1 - y/pi) / 2
  return (1 - y / Math.PI) / 2;
}

function mercatorX01ToLon(x01: number): number {
  return x01 * 360 - 180;
}

function mercatorY01ToLat(y01: number): number {
  const y = Math.PI * (1 - 2 * y01);
  const rad = 2 * Math.atan(Math.exp(y)) - Math.PI / 2;
  return (rad * 180) / Math.PI;
}

function lonLatToTileXYZ(lon: number, lat: number, zoom: number): TileXYZ {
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

function getTileRangeForBounds(
  bounds: LonLatBounds,
  zoom: number,
): {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
} {
  const topLeft = lonLatToTileXYZ(bounds.minLon, bounds.maxLat, zoom);
  const bottomRight = lonLatToTileXYZ(bounds.maxLon, bounds.minLat, zoom);

  const xMin = Math.min(topLeft.x, bottomRight.x);
  const xMax = Math.max(topLeft.x, bottomRight.x);
  const yMin = Math.min(topLeft.y, bottomRight.y);
  const yMax = Math.max(topLeft.y, bottomRight.y);

  return { xMin, xMax, yMin, yMax };
}

function chooseZoomForBounds(bounds: LonLatBounds, maxTextureSizePx: number): number {
  // Use normalized WebMercator extents to estimate pixel size at zoom.
  const minX = lonToMercatorX01(bounds.minLon);
  const maxX = lonToMercatorX01(bounds.maxLon);
  const minY = latToMercatorY01(bounds.maxLat);
  const maxY = latToMercatorY01(bounds.minLat);
  const dx = Math.max(1e-9, Math.abs(maxX - minX));
  const dy = Math.max(1e-9, Math.abs(maxY - minY));
  const d = Math.max(dx, dy);

  // pixels ≈ 256 * 2^z * d
  const z = Math.floor(Math.log2(maxTextureSizePx / (256 * d)));
  return clamp(z, 0, 20);
}

function lonLatToWorldPixelXY(lon: number, lat: number, zoom: number): { x: number; y: number } {
  const scale = 256 * 2 ** zoom;
  return {
    x: lonToMercatorX01(lon) * scale,
    y: latToMercatorY01(lat) * scale,
  };
}

async function fetchImageBitmap(url: string): Promise<ImageBitmap> {
  const res = await fetch(url, { mode: 'cors' });
  if (!res.ok) {
    throw new Error(`Tile fetch failed: ${res.status} ${res.statusText} (${url})`);
  }
  const blob = await res.blob();
  return createImageBitmap(blob);
}

async function buildRasterTilesCanvas(opts: {
  bounds: LonLatBounds;
  maxTextureSizePx: number;
  maxTilesPerAxis: number;
  tileSizePx: number;
  urlTemplate: string;
  debugLabel: string;
}): Promise<HTMLCanvasElement> {
  const { bounds, maxTextureSizePx, maxTilesPerAxis, tileSizePx, urlTemplate, debugLabel } = opts;

  let zoom = chooseZoomForBounds(bounds, maxTextureSizePx);
  let range = getTileRangeForBounds(bounds, zoom);
  let tilesX = range.xMax - range.xMin + 1;
  let tilesY = range.yMax - range.yMin + 1;

  // If too many tiles, reduce zoom until within limits.
  while ((tilesX > maxTilesPerAxis || tilesY > maxTilesPerAxis) && zoom > 0) {
    zoom -= 1;
    range = getTileRangeForBounds(bounds, zoom);
    tilesX = range.xMax - range.xMin + 1;
    tilesY = range.yMax - range.yMin + 1;
  }

  // eslint-disable-next-line no-console
  console.info(
    `[${debugLabel}] raster tiles: z=${zoom} grid=${tilesX}x${tilesY} template=${urlTemplate}`,
  );

  const canvas = document.createElement('canvas');
  canvas.width = tilesX * tileSizePx;
  canvas.height = tilesY * tileSizePx;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to get canvas 2D context');

  // Basic concurrency limit to avoid spiking network.
  const maxConcurrency = 6;
  const tasks: Array<() => Promise<void>> = [];

  for (let ty = 0; ty < tilesY; ty += 1) {
    for (let tx = 0; tx < tilesX; tx += 1) {
      const x = range.xMin + tx;
      const y = range.yMin + ty;
      const z = zoom;
      const url = urlTemplate
        .replace('{z}', String(z))
        .replace('{x}', String(x))
        .replace('{y}', String(y));

      tasks.push(async () => {
        const bmp = await fetchImageBitmap(url);
        ctx.drawImage(bmp, tx * tileSizePx, ty * tileSizePx, tileSizePx, tileSizePx);
        try {
          bmp.close?.();
        } catch (_) {}
      });
    }
  }

  let index = 0;
  const workers = new Array(Math.min(maxConcurrency, tasks.length)).fill(0).map(async () => {
    while (index < tasks.length) {
      const i = index;
      index += 1;
      // eslint-disable-next-line no-await-in-loop
      await tasks[i]();
    }
  });
  await Promise.all(workers);

  // Crop the stitched tile grid to the exact bounds (so the image matches the ground extents).
  // Without this, we include full tile edges which shifts features vs the 3D data.
  const topLeftPx = lonLatToWorldPixelXY(bounds.minLon, bounds.maxLat, zoom);
  const bottomRightPx = lonLatToWorldPixelXY(bounds.maxLon, bounds.minLat, zoom);
  const originX = range.xMin * tileSizePx;
  const originY = range.yMin * tileSizePx;

  const sx = clamp(Math.floor(topLeftPx.x - originX), 0, canvas.width - 1);
  const sy = clamp(Math.floor(topLeftPx.y - originY), 0, canvas.height - 1);
  const sw = clamp(Math.ceil(bottomRightPx.x - topLeftPx.x), 1, canvas.width - sx);
  const sh = clamp(Math.ceil(bottomRightPx.y - topLeftPx.y), 1, canvas.height - sy);

  const cropped = document.createElement('canvas');
  cropped.width = sw;
  cropped.height = sh;
  const croppedCtx = cropped.getContext('2d');
  if (!croppedCtx) throw new Error('Failed to get canvas 2D context (crop)');
  croppedCtx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);

  let outCanvas = cropped;
  if (outCanvas.width > maxTextureSizePx || outCanvas.height > maxTextureSizePx) {
    const ratio = Math.min(maxTextureSizePx / outCanvas.width, maxTextureSizePx / outCanvas.height);
    const scaled = document.createElement('canvas');
    scaled.width = Math.max(1, Math.round(outCanvas.width * ratio));
    scaled.height = Math.max(1, Math.round(outCanvas.height * ratio));
    const scaledCtx = scaled.getContext('2d');
    if (!scaledCtx) throw new Error('Failed to get canvas 2D context (scale)');
    scaledCtx.imageSmoothingEnabled = true;
    scaledCtx.imageSmoothingQuality = 'high';
    scaledCtx.drawImage(outCanvas, 0, 0, scaled.width, scaled.height);
    outCanvas = scaled;
  }

  // eslint-disable-next-line no-console
  console.info(`[${debugLabel}] raster canvas ready: ${outCanvas.width}x${outCanvas.height}`);
  return outCanvas;
}

function splitBoundsMercator(bounds: LonLatBounds, tilesX: number, tilesY: number): LonLatBounds[] {
  const minX = lonToMercatorX01(bounds.minLon);
  const maxX = lonToMercatorX01(bounds.maxLon);
  const minY = latToMercatorY01(bounds.maxLat); // top
  const maxY = latToMercatorY01(bounds.minLat); // bottom

  const out: LonLatBounds[] = [];
  for (let y = 0; y < tilesY; y += 1) {
    const y0 = minY + ((maxY - minY) * y) / tilesY;
    const y1 = minY + ((maxY - minY) * (y + 1)) / tilesY;
    for (let x = 0; x < tilesX; x += 1) {
      const x0 = minX + ((maxX - minX) * x) / tilesX;
      const x1 = minX + ((maxX - minX) * (x + 1)) / tilesX;

      out.push({
        minLon: mercatorX01ToLon(x0),
        maxLon: mercatorX01ToLon(x1),
        // remember: y grows downwards in normalized mercator
        minLat: mercatorY01ToLat(y1),
        maxLat: mercatorY01ToLat(y0),
      });
    }
  }

  return out;
}

function createHiddenMapContainer(width: number, height: number): HTMLDivElement {
  const el = document.createElement('div');
  el.style.width = `${width}px`;
  el.style.height = `${height}px`;
  // Keep it in the layout viewport; some browsers/GPU drivers behave poorly with
  // huge offscreen positions for WebGL-backed canvases.
  el.style.position = 'fixed';
  el.style.left = '0';
  el.style.top = '0';
  el.style.pointerEvents = 'none';
  el.style.opacity = '0';
  el.style.background = 'transparent';
  el.style.zIndex = '-1';
  document.body.appendChild(el);
  return el;
}

async function waitForMapReadyToSnapshot(
  map: maplibregl.Map,
  opts: { timeoutMs: number; renderFallbackDelayMs: number },
): Promise<void> {
  const { timeoutMs, renderFallbackDelayMs } = opts;

  // Stage 1: wait for initial load OR timeout (do not hang forever)
  await new Promise<void>((resolve) => {
    let done = false;

    const cleanup = () => {
      if (done) return;
      done = true;
      try {
        map.off('load', onLoad);
        map.off('error', onError);
      } catch (_) {}
    };

    const onLoad = () => {
      cleanup();
      resolve();
    };

    const onError = (_e: any) => {
      // Some style/source errors may still allow partial renders; don't block forever.
      cleanup();
      setTimeout(() => resolve(), 100);
    };

    if (map.loaded()) {
      cleanup();
      resolve();
      return;
    }

    map.once('load', onLoad);
    map.on('error', onError);

    setTimeout(() => {
      // eslint-disable-next-line no-console
      console.warn('[MapLibreSnapshot] load timeout; continuing with partial render');
      cleanup();
      resolve();
    }, timeoutMs);
  });

  await new Promise<void>((resolve) => {
    let done = false;

    const cleanup = () => {
      if (done) return;
      done = true;
      try {
        map.off('idle', onIdle);
        map.off('error', onError);
      } catch (_) {}
    };

    const onIdle = () => {
      cleanup();
      // one extra frame helps avoid partially-drawn WebGL canvases
      requestAnimationFrame(() => resolve());
    };

    const onFirstRender = () => {
      // If 'idle' never comes (very common with continuously loading vector tiles),
      // snapshot after the first render + small delay.
      setTimeout(() => {
        cleanup();
        resolve();
      }, renderFallbackDelayMs);
    };

    const onError = (_e: any) => {
      // Non-fatal: keep going; some tiles/fonts can fail and MapLibre still renders.
      // Resolve after a short delay to avoid hanging forever.
      cleanup();
      setTimeout(() => resolve(), 250);
    };

    map.on('idle', onIdle);
    map.once('render', onFirstRender);
    map.on('error', onError);

    setTimeout(() => {
      cleanup();
      resolve();
    }, timeoutMs);
  });
}

async function renderMapTileToCanvas(opts: {
  map: maplibregl.Map;
  bounds: LonLatBounds;
  outCanvas: HTMLCanvasElement;
  timeoutMs: number;
}): Promise<void> {
  const { map, bounds, outCanvas, timeoutMs } = opts;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) throw new Error('Failed to get 2D context');

  map.fitBounds(
    [
      [bounds.minLon, bounds.minLat],
      [bounds.maxLon, bounds.maxLat],
    ],
    {
      padding: 0,
      duration: 0,
      linear: true,
    } as any,
  );
  map.resize();
  try {
    // Help force a render cycle in some browsers
    (map as any).triggerRepaint?.();
  } catch (_) {}
  await waitForMapReadyToSnapshot(map, { timeoutMs, renderFallbackDelayMs: 400 });

  const src = map.getCanvas();
  ctx.clearRect(0, 0, outCanvas.width, outCanvas.height);
  try {
    ctx.drawImage(src, 0, 0, outCanvas.width, outCanvas.height);
  } catch (e) {
    // Most common real-world failure: SecurityError due to cross-origin resources without CORS.
    throw new Error(
      `Failed to copy MapLibre WebGL canvas into 2D canvas (likely CORS/tainted canvas). Details: ${
        (e as any)?.message ?? String(e)
      }`,
    );
  }
}

export async function buildMapTilesTextureCanvas(opts: {
  style: string | StyleSpecification;
  bounds: LonLatBounds;
  tilesX: number;
  tilesY: number;
  tileSizePx: number;
  debugLabel?: string;
  timeoutMs?: number;
}): Promise<HTMLCanvasElement> {
  const {
    style,
    bounds,
    tilesX,
    tilesY,
    tileSizePx,
    timeoutMs = 6000,
    debugLabel = 'xr-map-tiles',
  } = opts;

  const container = createHiddenMapContainer(tileSizePx, tileSizePx);

  const map = new maplibregl.Map({
    container,
    style: style as any,
    interactive: false,
    attributionControl: false,
    // MapLibre reads this from WebGL context attributes (more reliable than preserveDrawingBuffer flag)
    canvasContextAttributes: {
      preserveDrawingBuffer: true,
      antialias: true,
    } as any,
    pixelRatio: 1,
    fadeDuration: 0,
    // Avoid wrapping world copies in extreme zooms
    renderWorldCopies: false,
  } as any);

  // Reduce chance of hanging on missing glyphs/sprites by logging but not failing.
  map.on('error', (e: any) => {
    try {
      // eslint-disable-next-line no-console
      console.warn(`[${debugLabel}] MapLibre error`, e?.error ?? e);
    } catch (_) {}
  });

  try {
    // eslint-disable-next-line no-console
    console.info(
      `[${debugLabel}] building tiles canvas ${tilesX}x${tilesY} @ ${tileSizePx}px (style=${
        typeof style === 'string' ? style : 'object'
      })`,
    );
    await waitForMapReadyToSnapshot(map, { timeoutMs, renderFallbackDelayMs: 400 });

    const out = document.createElement('canvas');
    out.width = tilesX * tileSizePx;
    out.height = tilesY * tileSizePx;
    const outCtx = out.getContext('2d');
    if (!outCtx) throw new Error('Failed to get output canvas 2D context');

    const tileBounds = splitBoundsMercator(bounds, tilesX, tilesY);

    const tileCanvas = document.createElement('canvas');
    tileCanvas.width = tileSizePx;
    tileCanvas.height = tileSizePx;

    for (let ty = 0; ty < tilesY; ty += 1) {
      for (let tx = 0; tx < tilesX; tx += 1) {
        const b = tileBounds[ty * tilesX + tx];
        // eslint-disable-next-line no-await-in-loop
        await renderMapTileToCanvas({ map, bounds: b, outCanvas: tileCanvas, timeoutMs });
        outCtx.drawImage(tileCanvas, tx * tileSizePx, ty * tileSizePx);
      }
    }

    // eslint-disable-next-line no-console
    console.info(`[${debugLabel}] tiles canvas ready: ${out.width}x${out.height}`);

    return out;
  } finally {
    try {
      map.remove();
    } catch (_) {}
    try {
      document.body.removeChild(container);
    } catch (_) {}
  }
}

export async function createTerrainMapOverlay(opts: MapTilesOverlayOptions): Promise<Mesh | null> {
  const {
    scene,
    style,
    bounds,
    worldCenterXZ,
    worldSizeMeters,
    y = -0.09,
    maxTextureSizePx = 4096,
    tileSizePx = 1024,
    maxTilesPerAxis = 6,
    debugLabel,
  } = opts;

  const maxDimMeters = Math.max(worldSizeMeters.width, worldSizeMeters.height);
  const metersPerPixel = maxDimMeters / maxTextureSizePx;
  const desiredPxW = Math.ceil(worldSizeMeters.width / metersPerPixel);
  const desiredPxH = Math.ceil(worldSizeMeters.height / metersPerPixel);

  const tilesX = clamp(Math.ceil(desiredPxW / tileSizePx), 1, maxTilesPerAxis);
  const tilesY = clamp(Math.ceil(desiredPxH / tileSizePx), 1, maxTilesPerAxis);

  // eslint-disable-next-line no-console
  console.info(
    `[XR] map overlay request: meters=${worldSizeMeters.width.toFixed(1)}x${worldSizeMeters.height.toFixed(
      1,
    )} desiredPx=${desiredPxW}x${desiredPxH} tiles=${tilesX}x${tilesY}`,
  );

  const label = debugLabel ?? 'xr-map-overlay';

  // 1) Prefer raster stitching: faster, simpler, and avoids MapLibre load/idle hangs.
  // Carto Voyager raster tiles usually provide CORS and include labels.
  let canvas: HTMLCanvasElement | null = null;
  try {
    canvas = await buildRasterTilesCanvas({
      bounds,
      maxTextureSizePx,
      maxTilesPerAxis,
      tileSizePx: 256,
      urlTemplate: 'https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',
      debugLabel: label,
    });
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn(`[${label}] raster stitching failed; falling back to MapLibre snapshot`, e);
    canvas = null;
  }

  // 2) Fallback to MapLibre vector snapshot (may be slow/brittle)
  if (!canvas) {
    try {
      canvas = await buildMapTilesTextureCanvas({
        style,
        bounds,
        tilesX,
        tilesY,
        tileSizePx,
        debugLabel: label,
      });
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn('[XR] Failed to build map tiles canvas', e);
      return null;
    }
  }

  const texture = new DynamicTexture(
    'xr-map-overlay-texture',
    { width: canvas.width, height: canvas.height },
    scene,
    true,
  );
  const tctx = texture.getContext();
  tctx.clearRect(0, 0, canvas.width, canvas.height);
  tctx.drawImage(canvas, 0, 0);
  texture.update(false);
  try {
    texture.updateSamplingMode(Texture.TRILINEAR_SAMPLINGMODE);
    (texture as any).anisotropicFilteringLevel = 8;
  } catch (_) {}

  // Match world axes: +X east, +Z north. WebMercator pixel Y grows south, while Babylon V grows
  // with +Z, so we flip V to keep north at the top of the texture.
  try {
    texture.vScale = -1;
    texture.vOffset = 1;
  } catch (_) {}

  const overlay = MeshBuilder.CreateGround(
    'xr-map-overlay-ground',
    {
      width: worldSizeMeters.width,
      height: worldSizeMeters.height,
      subdivisions: 1,
    },
    scene,
  );

  overlay.position = new Vector3(worldCenterXZ.x, y, worldCenterXZ.z);
  overlay.receiveShadows = true;
  overlay.isPickable = false;

  const mat = new StandardMaterial('xr-map-overlay-mat', scene);
  mat.diffuseTexture = texture;
  mat.specularColor = new Color3(0, 0, 0);
  mat.emissiveColor = new Color3(1, 1, 1);
  mat.disableLighting = true;
  mat.backFaceCulling = false;
  // Avoid z-fighting with any underlying floor/terrain.
  try {
    (mat as any).zOffset = -2;
  } catch (_) {}
  overlay.material = mat;

  // Ensure shader compiles with texture bound
  try {
    void mat.forceCompilationAsync(overlay);
  } catch (_) {}

  // Force material rebind to avoid stale cached effect
  try {
    scene.resetCachedMaterial();
    scene.markAllMaterialsAsDirty(Material.TextureDirtyFlag | Material.MiscDirtyFlag);
    scene.getEngine().wipeCaches(true);
  } catch (_) {}

  return overlay;
}
