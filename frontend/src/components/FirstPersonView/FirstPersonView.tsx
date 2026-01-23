// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useEffect, useRef, forwardRef, useImperativeHandle, Ref, useState } from 'react';
import { createPortal } from 'react-dom';
import { Engine, Scene, Logger, Mesh, TransformNode } from '@babylonjs/core';
import { WebXRDefaultExperience } from '@babylonjs/core/XR/webXRDefaultExperience';
import XRManager from '../../xr/core/XRManager';
import PerformanceMonitor from '../../xr/core/performance/PerformanceMonitor';
import LoadingSpinner from '../../xr/components/LoadingSpinner';

/* eslint-disable */

export interface FirstPersonViewProps {
  readonly width: string | number;
  readonly height: string | number;
  readonly antialias: boolean;
  readonly geoData: GeoJSON.FeatureCollection;
  readonly onError: (error: unknown) => void;
  readonly xrSessionMode?: XRSessionMode;
  readonly onFeatureClick?: (properties: GeoJSON.GeoJsonProperties | null) => void;
}

export interface FirstPersonViewHandle {
  initXR: () => Promise<void>;
  toggleXRSession: () => Promise<void>;
  clearSelection: () => void;
}

type XRExperienceWithSession = WebXRDefaultExperience;
type XRSessionMode = 'immersive-vr' | 'immersive-ar';

export const FirstPersonView = forwardRef<FirstPersonViewHandle, FirstPersonViewProps>(
  (props: Readonly<FirstPersonViewProps>, ref: Ref<FirstPersonViewHandle>): React.ReactElement => {
    const { width, height, antialias, geoData, onError, onFeatureClick } = props;

    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const overlayRootRef = useRef<HTMLDivElement | null>(null);

    const engineRef = useRef<Engine | null>(null);
    const sceneRef = useRef<Scene | null>(null);

    const xrHelperRef = useRef<XRExperienceWithSession | null>(null);
    const xrManagerRef = useRef<XRManager | null>(null);
    const xrSessionModeRef = useRef<XRSessionMode>(props.xrSessionMode ?? 'immersive-vr');
    const perfMonitorRef = useRef<PerformanceMonitor | null>(null);

    const hasLoadedOnceRef = useRef(false);
    const xrInitializedRef = useRef(false);

    const [isLoading, setIsLoading] = useState(false);
    const [isARSessionActive, setIsARSessionActive] = useState(false);
    const [arOverlayProperties, setArOverlayProperties] =
      useState<GeoJSON.GeoJsonProperties | null>(null);

    const removeDefaultXRButtons = (): void => {
      if (typeof document === 'undefined') return;

      const xrButtons = document.querySelectorAll('[id*="VRButton"], [class*="VRButton"]');
      xrButtons.forEach((button) => button.remove());

      const xrButton = document.querySelector('.babylonVRicon, .webxr-button');
      if (xrButton) {
        xrButton.remove();
      }

      const xrOverlays = document.querySelectorAll('[id*="XR"], [class*="xr-ui"]');
      xrOverlays.forEach((overlay) => overlay.remove());
    };

    // Keep latest onError without re-creating the Babylon scene
    const onErrorRef = useRef(onError);
    useEffect(() => {
      onErrorRef.current = onError;
    }, [onError]);

    // Debounce refs para evitar múltiples clicks rápidos
    const lastClickTimeRef = useRef<number>(0);
    const lastSelectedMeshRef = useRef<Mesh | null>(null);
    const clickDebounceMs = 150;

    // Keep latest onFeatureClick without re-creating the Babylon scene
    const onFeatureClickRef = useRef(onFeatureClick);
    useEffect(() => {
      onFeatureClickRef.current = onFeatureClick;
    }, [onFeatureClick]);

    useEffect(() => {
      xrSessionModeRef.current = props.xrSessionMode ?? 'immersive-vr';
    }, [props.xrSessionMode]);

    // Keep a stable click handler reference
    const handleCanvasClickRef = useRef<((event: MouseEvent) => void) | null>(null);

    // 1) Create Engine/Scene/XRManager ONCE
    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      try {
        Logger.LogLevels = Logger.NoneLogLevel;

        const engine = new Engine(canvas, antialias, {
          preserveDrawingBuffer: true,
          stencil: true,
          alpha: true,
        });
        const scene = new Scene(engine);

        engineRef.current = engine;
        sceneRef.current = scene;

        // XRManager builds environment, cameras, interaction, etc.
        xrManagerRef.current = new XRManager(scene);
        if (overlayRootRef.current) {
          xrManagerRef.current.setARDomOverlayElement(overlayRootRef.current);
        } else {
          xrManagerRef.current.setARDomOverlayElement(containerRef.current);
        }

        perfMonitorRef.current = null;

        removeDefaultXRButtons();

        engine.runRenderLoop(() => {
          scene.render();
          xrManagerRef.current?.updateCulling();
          xrManagerRef.current?.updateUIPanel();

          // Update camera position based on keyboard input
          const deltaTime = engine.getDeltaTime() / 1000;
          xrManagerRef.current?.updateCamera(deltaTime);
        });

        const handleResize = (): void => {
          engine.resize();
        };

        // Create the click handler ONCE and store in ref
        const clickHandler = (event: MouseEvent): void => {
          const canvas = canvasRef.current;
          if (!canvas) return;

          // Solo si no estamos en XR
          if (xrHelperRef.current?.baseExperience?.sessionManager?.session) {
            return;
          }

          const rect = canvas.getBoundingClientRect();
          const x = event.clientX - rect.left;
          const y = event.clientY - rect.top;

          const xrManager = xrManagerRef.current;
          if (!xrManager) return;

          const mesh = xrManager.pickInteractiveMeshFromScreenPoint(x, y);
          if (mesh) {
            const isSameMesh = mesh === lastSelectedMeshRef.current;
            const now = Date.now();
            const timeSinceLastClick = now - lastClickTimeRef.current;

            // Debounce solo si es el mismo mesh consecutivamente (evita spamming)
            // Si es diferente mesh, permitir inmediatamente
            if (isSameMesh && timeSinceLastClick < clickDebounceMs) {
              return;
            }

            lastClickTimeRef.current = now;
            lastSelectedMeshRef.current = mesh;
          xrManager.clearSelection();

            // Extract feature properties and call onFeatureClick callback
            const metadata = mesh.metadata as any;
            const featureProperties = metadata?.featureProperties;

            if (onFeatureClickRef.current && featureProperties) {
              onFeatureClickRef.current(featureProperties);
            }
          }
        };

        handleCanvasClickRef.current = clickHandler;

        window.addEventListener('resize', handleResize);
        canvas?.addEventListener('click', handleCanvasClickRef.current!);

        return () => {
          window.removeEventListener('resize', handleResize);
          canvas?.removeEventListener('click', handleCanvasClickRef.current!);

          // XR should be disposed when the whole view unmounts
          xrHelperRef.current?.dispose();
          xrHelperRef.current = null;

          removeDefaultXRButtons();

          xrManagerRef.current?.onXRReady(null, null);
          xrManagerRef.current?.dispose();
          xrManagerRef.current = null;

          scene.dispose();
          engine.dispose();

          sceneRef.current = null;
          engineRef.current = null;
        };
      } catch (error) {
        onErrorRef.current?.(error);
        return undefined;
      }

      // IMPORTANT: do not depend on geoData/onError here; otherwise React will recreate the scene.
      // If antialias changes at runtime and you need it applied, you can choose to recreate intentionally.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // 2) First load (full build) + subsequent updates (incremental)
    useEffect(() => {
      const xrManager = xrManagerRef.current;
      if (!xrManager) return;

      const run = async (): Promise<void> => {
        try {
          if (!hasLoadedOnceRef.current) {
            setIsLoading(true);
            xrManagerRef.current?.setXRLoadingVisible(true);

            // Register callback to hide spinner when all resources are ready
            xrManager.setOnSceneReady(() => {
              // Schedule two more renders to ensure the scene is fully finalized and visible
              requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                  setIsLoading(false);
                  xrManagerRef.current?.setXRLoadingVisible(false);
                });
              });
            });

            await xrManager.loadGeoJSON(geoData);
            hasLoadedOnceRef.current = true;
            return;
          }

          setIsLoading(true);
          xrManagerRef.current?.setXRLoadingVisible(true);

          // Register callback to hide spinner when all resources are ready
          xrManager.setOnSceneReady(() => {
            // Schedule two more renders to ensure the scene is fully finalized and visible
            requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                  setIsLoading(false);
                  xrManagerRef.current?.setXRLoadingVisible(false);
                });
              });
            });

          await xrManager.updateGeoData(geoData);
        } catch (error) {
          setIsLoading(false);
          onErrorRef.current?.(error);
        }
      };

      void run();
    }, [geoData]);

    useEffect(() => {
      if (typeof document === 'undefined') return;

      if (!overlayRootRef.current) {
        const overlay = document.createElement('div');
        overlay.id = 'xr-ar-overlay-root';
        overlay.style.position = 'fixed';
        overlay.style.top = '0';
        overlay.style.left = '0';
        overlay.style.width = '100%';
        overlay.style.height = '100%';
        overlay.style.zIndex = '2147483000';
        overlay.style.pointerEvents = 'none';
        document.body.appendChild(overlay);
        overlayRootRef.current = overlay;

        xrManagerRef.current?.setARDomOverlayElement(overlay);
      }

      return () => {
        const overlay = overlayRootRef.current;
        if (overlay?.parentNode) {
          overlay.parentNode.removeChild(overlay);
        }
        overlayRootRef.current = null;
      };
    }, []);

    const initXR = async (): Promise<void> => {
      const scene = sceneRef.current;
      if (!scene) return;

      const sessionMode = xrSessionModeRef.current;

      try {
        // If you re-init XR, dispose previous
        xrHelperRef.current?.dispose();
        xrHelperRef.current = null;
        xrInitializedRef.current = false;

        const optionalFeatures =
          sessionMode === 'immersive-ar' ? ['dom-overlay'] : ['hand-tracking'];

        removeDefaultXRButtons();

        const xr = await WebXRDefaultExperience.CreateAsync(scene, {
          sessionMode,
          optionalFeatures,
          disableDefaultUI: true,
          uiOptions: {
            sessionMode,
            launchSimulator: false,
          },
        } as any);
        if (!xr) {
          console.error(`[XR] Failed to create XR experience for ${sessionMode}`);
          throw new Error(`XR session not created for ${sessionMode}`);
        }

        console.log(`[XR] Session initialized: ${sessionMode}`);
        xrHelperRef.current = xr;
        xrManagerRef.current?.onXRReady(xr, sessionMode);

        const sessionManager = xr.baseExperience?.sessionManager as any;
        if (sessionManager?.onXRSessionEnded) {
          sessionManager.onXRSessionEnded.add(() => {
            // eslint-disable-next-line no-console
            console.log('[XR] onXRSessionEnded: firing handler');
            setIsARSessionActive(false);
            setArOverlayProperties(null);
            // Restore non-XR behavior on next tick (session manager clears after callback)
            const xrRef = xrHelperRef.current;
            requestAnimationFrame(() => {
              xrManagerRef.current?.handleXRSessionEnded();
              xrManagerRef.current?.onXRReady(null, null);
              try {
                xrRef?.dispose();
              } catch (_) {}
              xrHelperRef.current = null;
              xrInitializedRef.current = false;
            });
          });
        }

        // Enter the selected XR session immediately
        const baseExperience = xr.baseExperience;
        await baseExperience.enterXRAsync(sessionMode, 'local-floor');

        const xrManager = xrManagerRef.current;

        if (sessionMode === 'immersive-ar') {
          setIsARSessionActive(true);
          xrManager?.setVRMeshSelectionCallback((properties) => {
            if (properties) {
              setArOverlayProperties(properties);
            }
            if (properties && onFeatureClickRef.current) {
              onFeatureClickRef.current(properties);
            }
          });
        }

        if (sessionMode === 'immersive-vr') {
          // Position camera rig at centroid so terrain is visible
          const xrCamera = xr.baseExperience.camera;
          const centroid = xrManagerRef.current?.getCentroid();
          if (xrCamera && centroid) {
            const parent = xrCamera.parent;
            const rig = parent instanceof TransformNode ? parent : null;
            if (rig) {
              rig.position.set(centroid.x, 0, centroid.z);
              console.log(
                `[XR] Positioned camera rig at centroid: (${centroid.x}, 0, ${centroid.z})`,
              );
            }
          }

          // Initialize badge button callbacks
          const uiPanel = (xrManagerRef.current as any).xrUIPanel;
          if (uiPanel) {
            // Badge button reserved for future use (not controlling panel visibility)
            uiPanel.onButton1Pressed = () => {
              console.log(`[XR Badge] Button pressed - reserved for future functionality`);
            };

            // Add menu item inside panel to start VR session
            if (uiPanel.setMenuItems) {
              uiPanel.setMenuItems([
                {
                  id: 'enter-vr',
                  label: 'Enter VR Session',
                  onSelect: () => {
                    void toggleXRSession();
                  },
                },
              ]);
            }
          }

          // Initialize voice recognition for XR
          if (xrManager) {
            // Set callback for when a mesh is selected in VR (trigger press)
            xrManager.setVRMeshSelectionCallback((properties) => {
              if (properties && uiPanel) {
                uiPanel.setFeatureProperties(properties);
                uiPanel.setPanelVisible(true);
                console.log('[XR] Mesh selected, showing properties in panel');
              }
            });

            xrManager.setVoiceCommandCallback((command, confidence, transcript) => {
              const turnStep = Math.PI / 6; // 30 degrees

              switch (command) {
                case 'teleport':
                  xrManager.teleportToLastTarget();
                  break;
                case 'info': {
                  const active = xrManager.toggleInfoOverlay();
                  console.log(`[XR Voice] Info overlay ${active ? 'enabled' : 'disabled'}`);
                  break;
                }
                case 'turn-left':
                  xrManager.rotateYaw(-turnStep);
                  break;
                case 'turn-right':
                  xrManager.rotateYaw(turnStep);
                  break;
                default:
                  break;
              }

              console.log(
                `[XR Voice] Command: ${command}, Confidence: ${(confidence * 100).toFixed(0)}%, Transcript: "${transcript}"`,
              );
            });
            xrManager.startVoiceRecognition();
            console.log(`[XR Voice] Recognition start requested`);
          } else {
            console.warn('[XR Voice] XRManager not available for voice');
          }
        }
      } catch (xrError) {
        console.error(`[XR] Session init error for ${sessionMode}:`, xrError);
        onErrorRef.current?.(xrError);
      }
    };

    const toggleXRSession = async (): Promise<void> => {
      try {
        const xr = xrHelperRef.current;
        if (!xr) return;

        const baseExperience = xr.baseExperience;
        if (!baseExperience) return;

        const isInSession = baseExperience.sessionManager?.session;

        if (isInSession) {
          // Already in XR session; treat as idempotent enter.
          return;
        }

        const sessionMode = xrSessionModeRef.current;
        console.log(`[XR] Entering session: ${sessionMode}`);
        await baseExperience.enterXRAsync(sessionMode, 'local-floor');

        // Wait one frame so XR camera/rig is ready
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => resolve());
        });

        if (xrInitializedRef.current) return;

        const xrCamera = xr.baseExperience.camera;
        const centroid = xrManagerRef.current?.getCentroid();

        // In your current XRManager, centroid is usually (0,0,0) because you recenter the dataset.
        // Still safe to apply, and keeps behavior consistent if centroid becomes non-zero later.
        if (sessionMode !== 'immersive-vr') return;
        if (!xrCamera || !centroid) return;

        const parent = xrCamera.parent;
        const rig = parent instanceof TransformNode ? parent : null;
        if (!rig) return;

        rig.position.set(centroid.x, 0, centroid.z);

        xrInitializedRef.current = true;
      } catch (error) {
        onErrorRef.current?.(error);
      }
    };

    useImperativeHandle(ref, () => ({
      initXR,
      toggleXRSession,
      clearSelection: () => {
        xrManagerRef.current?.clearSelection();
      },
    }));

    return (
      <div ref={containerRef} style={{ position: 'relative', width, height, zIndex: 1 }}>
        <LoadingSpinner visible={isLoading} message="Cargando escena..." />
        {overlayRootRef.current &&
          isARSessionActive &&
          arOverlayProperties &&
          createPortal(
            <div
              style={{
                position: 'fixed',
                top: '16px',
                right: '16px',
                zIndex: 5,
                maxWidth: '320px',
                maxHeight: '70%',
                overflow: 'auto',
                background: 'rgba(17, 24, 39, 0.92)',
                color: '#f9fafb',
                padding: '14px 14px 10px',
                borderRadius: '10px',
                boxShadow: '0 12px 28px rgba(0,0,0,0.35)',
                pointerEvents: 'auto',
                fontFamily: 'Inter, system-ui, -apple-system, Segoe UI, sans-serif',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '10px',
                }}
              >
                <div style={{ fontSize: '14px', fontWeight: 700 }}>
                  {String((arOverlayProperties as any)?.name ?? 'Detalles')}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setArOverlayProperties(null);
                    xrManagerRef.current?.clearSelection();
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#f9fafb',
                    fontSize: '16px',
                    cursor: 'pointer',
                  }}
                  aria-label="Cerrar"
                >
                  ✕
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '6px' }}>
                {Object.entries(arOverlayProperties)
                  .filter(([, value]) => value !== null && value !== undefined)
                  .slice(0, 20)
                  .map(([key, value]) => (
                    <div
                      key={key}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: '12px',
                        fontSize: '12px',
                        borderBottom: '1px solid rgba(255,255,255,0.08)',
                        paddingBottom: '4px',
                      }}
                    >
                      <span style={{ color: '#9ca3af' }}>{key}</span>
                      <span style={{ textAlign: 'right', color: '#f9fafb' }}>{String(value)}</span>
                    </div>
                  ))}
              </div>
            </div>,
            overlayRootRef.current,
          )}
        <canvas
          ref={canvasRef}
          style={{
            width: '100%',
            height: '100%',
            outline: 'none',
            display: 'block',
            margin: 0,
            padding: 0,
            touchAction: 'none',
            pointerEvents: 'auto',
          }}
        />
      </div>
    );
  },
);

FirstPersonView.displayName = 'FirstPersonView';
