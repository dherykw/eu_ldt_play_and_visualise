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

    
    const onErrorRef = useRef(onError);
    useEffect(() => {
      onErrorRef.current = onError;
    }, [onError]);

    
    const lastClickTimeRef = useRef<number>(0);
    const lastSelectedMeshRef = useRef<Mesh | null>(null);
    const clickDebounceMs = 150;

    
    const onFeatureClickRef = useRef(onFeatureClick);
    useEffect(() => {
      onFeatureClickRef.current = onFeatureClick;
    }, [onFeatureClick]);

    useEffect(() => {
      xrSessionModeRef.current = props.xrSessionMode ?? 'immersive-vr';
    }, [props.xrSessionMode]);

    
    const handleCanvasClickRef = useRef<((event: MouseEvent) => void) | null>(null);

    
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

          
          const deltaTime = engine.getDeltaTime() / 1000;
          xrManagerRef.current?.updateCamera(deltaTime);
        });

        const handleResize = (): void => {
          engine.resize();
        };

        
        const clickHandler = (event: MouseEvent): void => {
          const canvas = canvasRef.current;
          if (!canvas) return;

          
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

            
            
            if (isSameMesh && timeSinceLastClick < clickDebounceMs) {
              return;
            }

            lastClickTimeRef.current = now;
            lastSelectedMeshRef.current = mesh;
          xrManager.clearSelection();

            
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

      
      
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    
    useEffect(() => {
      const xrManager = xrManagerRef.current;
      if (!xrManager) return;

      const run = async (): Promise<void> => {
        try {
          if (!hasLoadedOnceRef.current) {
            setIsLoading(true);
            xrManagerRef.current?.setXRLoadingVisible(true);

            
            xrManager.setOnSceneReady(() => {
              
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

          
          xrManager.setOnSceneReady(() => {
            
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
          pointerSelectionOptions: {
            useUtilityLayer: true,
          },
        } as any);
        if (!xr) {
                    throw new Error(`XR session not created for ${sessionMode}`);
        }

                xrHelperRef.current = xr;
        xrManagerRef.current?.onXRReady(xr, sessionMode);

        const sessionManager = xr.baseExperience?.sessionManager as any;
        if (sessionManager?.onXRSessionEnded) {
          sessionManager.onXRSessionEnded.add(() => {
            // eslint-disable-next-line no-console
                        setIsARSessionActive(false);
            setArOverlayProperties(null);
            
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
          
          const xrCamera = xr.baseExperience.camera;
          const centroid = xrManagerRef.current?.getCentroid();
          if (xrCamera && centroid) {
            const parent = xrCamera.parent;
            const rig = parent instanceof TransformNode ? parent : null;
            if (rig) {
              rig.position.set(centroid.x, 0, centroid.z);
                          }
          }

          
          const uiPanel = (xrManagerRef.current as any).xrUIPanel;
          if (uiPanel) {
            
            uiPanel.onButton1Pressed = () => {
                          };

            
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

          
          if (xrManager) {
            
            xrManager.setVRMeshSelectionCallback((properties) => {
              if (properties && uiPanel) {
                uiPanel.setFeatureProperties(properties);
                uiPanel.setPanelVisible(true);
                              }
            });

            xrManager.setVoiceCommandCallback((command, confidence, transcript) => {
              const turnStep = Math.PI / 6; 

              switch (command) {
                case 'teleport':
                  xrManager.teleportToLastTarget();
                  break;
                case 'info': {
                  const active = xrManager.toggleInfoOverlay();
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

                          });
            xrManager.startVoiceRecognition();
                      } else {
                      }
        }
      } catch (xrError) {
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
          
          return;
        }

        const sessionMode = xrSessionModeRef.current;
                await baseExperience.enterXRAsync(sessionMode, 'local-floor');

        
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => resolve());
        });

        if (xrInitializedRef.current) return;

        const xrCamera = xr.baseExperience.camera;
        const centroid = xrManagerRef.current?.getCentroid();

        
        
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
