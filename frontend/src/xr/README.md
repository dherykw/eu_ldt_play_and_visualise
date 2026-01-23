# XR Rendering Module

A focused guide for the XR rendering stack built on Babylon.js within the EU LDT Play and Visualise frontend. This module turns GeoJSON building data into an explorable 3D scene with WebXR support, interactive labels, and multiple navigation modes.

## Scope

- WebXR-enabled rendering loop that works on desktop and VR headsets.
- GeoJSON ingestion to extrude buildings with per-feature metadata.
- Multi-mode navigation: walkable (grounded) and free-fly.
- Dynamic floors (basic plane, bounding-box sized, tiled) to anchor teleportation and collisions.
- Pointer-based hover/select interactions with 3D labels.

## Architecture at a Glance

- Renderer: [frontend/src/xr/core/XRManager.ts](frontend/src/xr/core/XRManager.ts) orchestrates engine, scene, camera manager, XR helper, GeoJSON extrusion, and floor modes.
- Scene setup: [frontend/src/xr/core/SceneBuilder.ts](frontend/src/xr/core/SceneBuilder.ts) wires lights, skybox, fog, and instantiates the GIS floor.
- Cameras: [frontend/src/xr/core/cameras/CameraManager.ts](frontend/src/xr/core/cameras/CameraManager.ts) swaps between walk and fly; implementations in [frontend/src/xr/core/cameras/CameraGISWalkable.ts](frontend/src/xr/core/cameras/CameraGISWalkable.ts) and [frontend/src/xr/core/cameras/CameraGISFreeFly.ts](frontend/src/xr/core/cameras/CameraGISFreeFly.ts).
- Floor system: [frontend/src/xr/core/floor/GISFloor.ts](frontend/src/xr/core/floor/GISFloor.ts) builds ground meshes sized to either a default area, the loaded data bounding box, or a tiled plane.
- Interaction: [frontend/src/xr/core/interaction/InteractionManager.ts](frontend/src/xr/core/interaction/InteractionManager.ts) handles hover highlighting, label placement, and XR controller selection.
- Materials: [frontend/src/xr/core/materials/BuildingMaterial.ts](frontend/src/xr/core/materials/BuildingMaterial.ts) (and optional AO variant) define the building look.

## Prerequisites

- Node 18+ and pnpm/yarn/npm installed.
- A secure context (https or localhost) for WebXR; a headset or WebXR emulator for full testing.
- GeoJSON data containing `features[].geometry` of type `Polygon` or `MultiPolygon` with `coordinates` in lon/lat.

## Quick Start

1. Install frontend deps (from repository root or `frontend/`):

```bash
pnpm install
pnpm dev
```

2. Mount the XR canvas in your React view (example below) and ensure the page is served over https or localhost.
3. Load GeoJSON once the renderer is ready; use `initial_uv` or `name` in feature properties to label buildings.

## Minimal Usage Example

```tsx
import { useEffect, useRef } from 'react';
import XRManager from './xr/core/XRManager';

export function XRView() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<XRManager | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new XRManager(canvas);
    rendererRef.current = renderer;

    // Example: load GeoJSON data (replace with real source)
    fetch('/data/buildings.geojson')
      .then((res) => res.json())
      .then((data) => renderer.loadGeoJSON(data));

    return () => renderer.dispose();
  }, []);

  return <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />;
}
```

## Core Behaviors

- GeoJSON extrusion: footprints are converted to planar meshes and extruded with a color gradient; `initial_uv` drives default height (dm → m) when available.
- Camera modes: call `renderer.setCameraMode('walk' | 'fly')` to toggle between grounded and free-fly navigation.
- Floors: call `renderer.setFloorMode('basic' | 'bbox' | 'tiles')` after data load to match the scene scale for teleportation and interaction.
- Interaction: every extruded mesh is registered with a label for hover and trigger select events; wire custom logic via `interactionManager.onSelect` if needed.
- XR helpers: teleportation, controller pointer selection, and laser visuals are enabled via Babylon's default XR experience.

## File/Asset Conventions

- Skybox textures: served from `/XR/textures/skybox/` with `_px/_py/_pz/_nx/_ny/_nz` suffixes.
- Building materials: tweak colors or ambient occlusion in [frontend/src/xr/core/materials/BuildingMaterial.ts](frontend/src/xr/core/materials/BuildingMaterial.ts).
- Floor visuals: Fresnel-based shading in [frontend/src/xr/core/floor/GISFloor.ts](frontend/src/xr/core/floor/GISFloor.ts); adjust for project palette.

## Testing and Debugging

- Desktop: verify controls (WASD walk/fly, QE vertical in fly mode) and hover labels without a headset.
- XR: confirm teleportation, pointer selection, and label readability; ensure floor mesh is pickable to allow teleport.
- Performance: large GeoJSON files are processed on the main thread; consider slicing input or offloading if scenes stutter.

## Next Steps

- Add batching or instancing for complex city models.
- Plug in real metadata (energy, occupants, etc.) to `InteractionManager` labels or selection callbacks.
- Integrate tiled floors with streamed datasets and lazy loading.
