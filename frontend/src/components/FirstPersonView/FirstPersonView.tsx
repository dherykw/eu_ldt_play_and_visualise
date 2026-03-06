// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Javier Serra Campos
 */
import {
  useEffect,
  useRef,
  forwardRef,
  useImperativeHandle,
  Ref,
  useState,
  useReducer,
  useMemo,
  useCallback,
} from 'react';
import { createPortal } from 'react-dom';
import { Engine, Scene, Logger, Mesh, TransformNode } from '@babylonjs/core';
import { WebXRDefaultExperience } from '@babylonjs/core/XR/webXRDefaultExperience';
import type { WebXRDefaultExperienceOptions } from '@babylonjs/core/XR/webXRDefaultExperience';
import type { IWebXRDomOverlayOptions } from '@babylonjs/core/XR/features/WebXRDOMOverlay';
import { WebXRFeatureName } from '@babylonjs/core/XR/webXRFeaturesManager';
import { useTranslation } from 'react-i18next';
import XRManager from '../../xr/core/XRManager';
import PerformanceMonitor from '../../xr/core/performance/PerformanceMonitor';
import LoadingSpinner from '../../xr/components/LoadingSpinner';
import {
  getDetailsPanelEntries,
  sanitizeDetailsPanelProperties,
} from '../../xr/core/geo/GeoFeatureProps';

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
type OrientationLock =
  | 'any'
  | 'natural'
  | 'landscape'
  | 'portrait'
  | 'portrait-primary'
  | 'portrait-secondary'
  | 'landscape-primary'
  | 'landscape-secondary';
type OrientationWithLock = ScreenOrientation & {
  lock?: (orientation: OrientationLock) => Promise<void>;
};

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

const getFeatureProperties = (metadata: unknown): GeoJSON.GeoJsonProperties | null => {
  if (!metadata || typeof metadata !== 'object') return null;
  if (!('featureProperties' in metadata)) return null;
  const value = (metadata as { featureProperties?: unknown }).featureProperties;
  return (value as GeoJSON.GeoJsonProperties | null) ?? null;
};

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
    const xrSessionModeRef = useRef<XRSessionMode>('immersive-vr');
    const perfMonitorRef = useRef<PerformanceMonitor | null>(null);

    const hasLoadedOnceRef = useRef(false);
    const xrInitializedRef = useRef(false);
    const antialiasRef = useRef(antialias);

    const [isLoading, setIsLoading] = useState(false);
    const [isARSessionActive, setIsARSessionActive] = useState(false);
    const [arOrientationBlocked, setArOrientationBlocked] = useState(false);
    const [arOverlayProperties, setArOverlayProperties] =
      useState<GeoJSON.GeoJsonProperties | null>(null);
    const [arOverlayPage, setArOverlayPage] = useState(0);
    const [arOverlayCollapsed, setArOverlayCollapsed] = useState(false);
    const [arOverlayItemsPerPage, setArOverlayItemsPerPage] = useState(10);
    const [arOverlayMaxHeight, setArOverlayMaxHeight] = useState<number | null>(null);
    const [xrManagerInitVersion, bumpXrManagerInitVersion] = useReducer((v: number) => v + 1, 0);
    const { t } = useTranslation();
    const arOverlayPanelRef = useRef<HTMLDivElement | null>(null);
    const isARSessionActiveRef = useRef(isARSessionActive);
    const prevItemsPerPageRef = useRef(arOverlayItemsPerPage);

    useEffect(() => {
      isARSessionActiveRef.current = isARSessionActive;
    }, [isARSessionActive]);

    useEffect(() => {
      setArOverlayPage(0);
      setArOverlayCollapsed(false);
    }, [arOverlayProperties]);

    useEffect(() => {
      if (typeof window === 'undefined') return undefined;
      const calculateLayout = (): { maxHeight: number; itemsPerPage: number } => {
        const viewportHeight = window.innerHeight || 0;
        if (viewportHeight <= 0) {
          return { maxHeight: 320, itemsPerPage: 6 };
        }

        const bottomSafe = Math.max(150, Math.round(viewportHeight * 0.2));
        const maxHeight = Math.max(
          240,
          Math.min(Math.round(viewportHeight * 0.62), viewportHeight - bottomSafe),
        );

        const reservedHeight = 160;
        const rowHeight = 28;
        const available = Math.max(0, maxHeight - reservedHeight);
        const rows = Math.floor(available / rowHeight);
        const itemsPerPage = Math.max(4, Math.min(7, rows || 4));

        return { maxHeight, itemsPerPage };
      };

      const updateLayout = (): void => {
        const { maxHeight, itemsPerPage } = calculateLayout();
        setArOverlayMaxHeight(maxHeight);
        setArOverlayItemsPerPage(itemsPerPage);
      };

      updateLayout();
      window.addEventListener('resize', updateLayout);
      window.addEventListener('orientationchange', updateLayout);
      return () => {
        window.removeEventListener('resize', updateLayout);
        window.removeEventListener('orientationchange', updateLayout);
      };
    }, []);

    const arOverlayEntries = useMemo(() => {
      return getDetailsPanelEntries(arOverlayProperties);
    }, [arOverlayProperties]);

    useEffect(() => {
      const prev = prevItemsPerPageRef.current;
      if (prev === arOverlayItemsPerPage) return;
      prevItemsPerPageRef.current = arOverlayItemsPerPage;

      setArOverlayPage((current) => {
        if (prev <= 0) return 0;
        const total = arOverlayEntries.length;
        const prevPageCount = Math.max(1, Math.ceil(total / prev));
        const prevPageSafe = Math.min(current, prevPageCount - 1);
        const startIndex = prevPageSafe * prev;
        return Math.floor(startIndex / arOverlayItemsPerPage);
      });
    }, [arOverlayItemsPerPage, arOverlayEntries.length]);
    const arOverlayPageCount = Math.max(
      1,
      Math.ceil(arOverlayEntries.length / arOverlayItemsPerPage),
    );
    const arOverlayPageSafe = Math.min(arOverlayPage, Math.max(0, arOverlayPageCount - 1));
    const arOverlayPageEntries = arOverlayEntries.slice(
      arOverlayPageSafe * arOverlayItemsPerPage,
      (arOverlayPageSafe + 1) * arOverlayItemsPerPage,
    );
    const arOverlayTotal = arOverlayEntries.length;
    const arOverlayStart = arOverlayTotal === 0 ? 0 : arOverlayPageSafe * arOverlayItemsPerPage + 1;
    const arOverlayEnd =
      arOverlayTotal === 0
        ? 0
        : Math.min((arOverlayPageSafe + 1) * arOverlayItemsPerPage, arOverlayTotal);
    const arOverlayHasPrev = arOverlayPageSafe > 0;
    const arOverlayHasNext = arOverlayPageSafe < arOverlayPageCount - 1;

    const onErrorRef = useRef(onError);
    useEffect(() => {
      onErrorRef.current = onError;
    }, [onError]);

    useEffect(() => {
      antialiasRef.current = antialias;
    }, [antialias]);

    const lastClickTimeRef = useRef<number>(0);
    const lastSelectedMeshRef = useRef<Mesh | null>(null);

    const onFeatureClickRef = useRef(onFeatureClick);
    useEffect(() => {
      onFeatureClickRef.current = onFeatureClick;
    }, [onFeatureClick]);

    const resolveXRSessionMode = useCallback(async (): Promise<XRSessionMode | null> => {
      const xr = typeof navigator !== 'undefined' ? navigator.xr : null;
      if (!xr?.isSessionSupported) {
        return null;
      }

      if (props.xrSessionMode) {
        try {
          const supported = await xr.isSessionSupported(props.xrSessionMode);
          return supported ? props.xrSessionMode : null;
        } catch {
          // ignore
          return null;
        }
      }

      try {
        const [supportsAR, supportsVR] = await Promise.all([
          xr.isSessionSupported('immersive-ar'),
          xr.isSessionSupported('immersive-vr'),
        ]);
        if (supportsAR) return 'immersive-ar';
        if (supportsVR) return 'immersive-vr';
        return null;
      } catch {
        // ignore
        return null;
      }
    }, [props.xrSessionMode]);

    const isPortraitViewport = useCallback((): boolean => {
      if (typeof window === 'undefined') return false;
      const viewport = window.visualViewport;
      if (viewport) {
        return viewport.height > viewport.width;
      }
      const orientationType = window.screen?.orientation?.type;
      if (orientationType) {
        return orientationType.startsWith('portrait');
      }
      return window.innerHeight > window.innerWidth;
    }, []);

    const ensureLandscapeForAR = useCallback(async (): Promise<boolean> => {
      if (typeof window === 'undefined') return true;
      if (!isPortraitViewport()) {
        setArOrientationBlocked(false);
        return true;
      }

      try {
        const orientation = (window.screen?.orientation ?? null) as OrientationWithLock | null;
        if (orientation?.lock) {
          await orientation.lock('landscape');
        }
      } catch {
        // ignore
      }

      if (isPortraitViewport()) {
        setArOrientationBlocked(true);
        return false;
      }

      setArOrientationBlocked(false);
      return true;
    }, [isPortraitViewport]);

    useEffect(() => {
      if (typeof window === 'undefined') return undefined;
      const updateBlocked = (): void => {
        if (!isPortraitViewport()) {
          setArOrientationBlocked(false);
        }
      };
      updateBlocked();
      window.addEventListener('resize', updateBlocked);
      window.addEventListener('orientationchange', updateBlocked);
      const viewport = window.visualViewport;
      viewport?.addEventListener('resize', updateBlocked);
      const orientation = window.screen?.orientation;
      orientation?.addEventListener('change', updateBlocked as EventListener);
      return () => {
        window.removeEventListener('resize', updateBlocked);
        window.removeEventListener('orientationchange', updateBlocked);
        viewport?.removeEventListener('resize', updateBlocked);
        orientation?.removeEventListener('change', updateBlocked as EventListener);
      };
    }, [isPortraitViewport]);

    useEffect(() => {
      let cancelled = false;

      const resolveMode = async (): Promise<void> => {
        const mode = await resolveXRSessionMode();
        if (cancelled) return;
        if (mode) {
          xrSessionModeRef.current = mode;
        }
      };

      void resolveMode();

      return () => {
        cancelled = true;
      };
    }, [resolveXRSessionMode]);

    const handleCanvasClickRef = useRef<((event: MouseEvent) => void) | null>(null);

    useEffect(() => {
      let cleanup: (() => void) | null = null;
      let cancelled = false;

      const frameId = requestAnimationFrame(() => {
        if (cancelled) return;

        const canvas = canvasRef.current;
        if (!canvas) return;

        try {
          Logger.LogLevels = Logger.NoneLogLevel;

          const antialiasValue = antialiasRef.current;
          const engine = new Engine(canvas, antialiasValue, {
            preserveDrawingBuffer: true,
            stencil: true,
            alpha: true,
          });
          const scene = new Scene(engine);

          engineRef.current = engine;
          sceneRef.current = scene;

          xrManagerRef.current = new XRManager(scene);
          bumpXrManagerInitVersion();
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

          const clickDebounceMs = 150;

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

              const metadata = mesh.metadata as unknown;
              const featureProperties = getFeatureProperties(metadata);
              const detailsProperties = sanitizeDetailsPanelProperties(featureProperties);

              if (onFeatureClickRef.current && detailsProperties && !isARSessionActiveRef.current) {
                onFeatureClickRef.current(detailsProperties);
              }
            }
          };

          handleCanvasClickRef.current = clickHandler;

          window.addEventListener('resize', handleResize);
          if (handleCanvasClickRef.current) {
            canvas.addEventListener('click', handleCanvasClickRef.current);
          }

          cleanup = () => {
            window.removeEventListener('resize', handleResize);
            if (handleCanvasClickRef.current) {
              canvas.removeEventListener('click', handleCanvasClickRef.current);
            }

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
        }
      });

      return () => {
        cancelled = true;
        cancelAnimationFrame(frameId);
        cleanup?.();
      };
    }, []);

    const finishLoading = (): void => {
      setIsLoading(false);
      xrManagerRef.current?.setXRLoadingVisible(false);
    };

    const scheduleSecondFrame = (): void => {
      requestAnimationFrame(finishLoading);
    };

    const scheduleLoadingComplete = (): void => {
      requestAnimationFrame(scheduleSecondFrame);
    };

    useEffect(() => {
      const xrManager = xrManagerRef.current;
      if (!xrManager) return;

      const run = async (): Promise<void> => {
        try {
          if (!hasLoadedOnceRef.current) {
            setIsLoading(true);
            xrManagerRef.current?.setXRLoadingVisible(true);

            xrManager.setOnSceneReady(() => {
              scheduleLoadingComplete();
            });

            await xrManager.loadGeoJSON(geoData);
            hasLoadedOnceRef.current = true;
            return;
          }

          setIsLoading(true);
          xrManagerRef.current?.setXRLoadingVisible(true);

          xrManager.setOnSceneReady(() => {
            scheduleLoadingComplete();
          });

          await xrManager.updateGeoData(geoData);
        } catch (error) {
          setIsLoading(false);
          onErrorRef.current?.(error);
        }
      };

      void run();
    }, [geoData, xrManagerInitVersion]);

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

    const prepareSessionMode = async (sessionMode: XRSessionMode): Promise<boolean> => {
      if (sessionMode !== 'immersive-ar') {
        setArOrientationBlocked(false);
        return true;
      }
      const ok = await ensureLandscapeForAR();
      return ok;
    };

    const createXRExperience = async (
      scene: Scene,
      sessionMode: XRSessionMode,
    ): Promise<WebXRDefaultExperience | null> => {
      xrHelperRef.current?.dispose();
      xrHelperRef.current = null;
      xrInitializedRef.current = false;

      const optionalFeatures = sessionMode === 'immersive-ar' ? ['dom-overlay'] : ['hand-tracking'];

      removeDefaultXRButtons();

      const xrOptions: WebXRDefaultExperienceOptions = {
        optionalFeatures,
        disableDefaultUI: true,
        uiOptions: {
          sessionMode,
        },
        pointerSelectionOptions: {
          useUtilityLayer: true,
        },
      };

      return WebXRDefaultExperience.CreateAsync(scene, xrOptions);
    };

    const registerXREndHandlers = (xr: WebXRDefaultExperience): void => {
      const sessionManager = xr.baseExperience?.sessionManager;
      if (!sessionManager?.onXRSessionEnded) return;
      sessionManager.onXRSessionEnded.add(() => {
        setIsARSessionActive(false);
        setArOverlayProperties(null);

        const xrRef = xrHelperRef.current;
        requestAnimationFrame(() => {
          xrManagerRef.current?.handleXRSessionEnded();
          xrManagerRef.current?.onXRReady(null, null);
          try {
            xrRef?.dispose();
          } catch {
            // ignore
          }
          xrHelperRef.current = null;
          xrInitializedRef.current = false;
        });
      });
    };

    const ensureARDomOverlayFeature = (xr: WebXRDefaultExperience): void => {
      const featuresManager = xr.baseExperience?.featuresManager;
      if (!featuresManager) return;

      const enabled = featuresManager.getEnabledFeatures?.() ?? [];
      if (enabled.includes(WebXRFeatureName.DOM_OVERLAY)) return;

      const element = overlayRootRef.current ?? containerRef.current ?? canvasRef.current;
      if (!element) return;

      try {
        const options: IWebXRDomOverlayOptions = {
          element,
          supressXRSelectEvents: false,
        };
        featuresManager.enableFeature(WebXRFeatureName.DOM_OVERLAY, 'latest', options);
      } catch {
        // ignore
      }
    };

    const applySessionModeSetup = (
      xr: WebXRDefaultExperience,
      sessionMode: XRSessionMode,
    ): void => {
      const xrManager = xrManagerRef.current;

      if (sessionMode === 'immersive-ar') {
        setIsARSessionActive(true);
        xrManager?.onXRReady(xr, sessionMode);
        xrManager?.setVRMeshSelectionCallback((properties) => {
          if (properties) {
            setArOverlayProperties(sanitizeDetailsPanelProperties(properties));
          }
        });
        return;
      }

      xrManager?.onXRReady(xr, sessionMode);
      if (sessionMode !== 'immersive-vr') return;

      const xrCamera = xr.baseExperience.camera;
      const centroid = xrManagerRef.current?.getCentroid();
      if (xrCamera && centroid) {
        const parent = xrCamera.parent;
        const rig = parent instanceof TransformNode ? parent : null;
        if (rig) {
          rig.position.set(centroid.x, 0, centroid.z);
        }
      }

      const uiPanel = xrManagerRef.current?.getUIPanel();
      if (!xrManager) return;

      xrManager.setVRMeshSelectionCallback((properties) => {
        if (properties && uiPanel) {
          uiPanel.setFeatureProperties(sanitizeDetailsPanelProperties(properties));
          uiPanel.setPanelVisible(true);
        }
      });

      xrManager.setVoiceCommandCallback((command) => {
        const turnStep = Math.PI / 6;

        switch (command) {
          case 'teleport':
            xrManager.teleportToLastTarget();
            break;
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
    };

    const initXR = async (): Promise<void> => {
      const scene = sceneRef.current;
      if (!scene) return;

      const sessionMode = await resolveXRSessionMode();
      if (!sessionMode) return;

      const ok = await prepareSessionMode(sessionMode);
      if (!ok) return;

      xrSessionModeRef.current = sessionMode;

      try {
        const xr = await createXRExperience(scene, sessionMode);
        if (!xr) {
          throw new Error(`XR session not created for ${sessionMode}`);
        }

        xrHelperRef.current = xr;
        registerXREndHandlers(xr);
        if (sessionMode === 'immersive-ar') {
          ensureARDomOverlayFeature(xr);
        }

        await xr.baseExperience.enterXRAsync(sessionMode, 'local-floor');
        applySessionModeSetup(xr, sessionMode);
      } catch (xrError) {
        setIsARSessionActive(false);
        setArOverlayProperties(null);
        xrManagerRef.current?.onXRReady(null, null);
        try {
          xrHelperRef.current?.dispose();
        } catch {
          // ignore
        }
        xrHelperRef.current = null;
        xrInitializedRef.current = false;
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

        const sessionMode = await resolveXRSessionMode();
        if (!sessionMode) {
          return;
        }
        if (sessionMode !== 'immersive-ar') {
          setArOrientationBlocked(false);
        }
        if (sessionMode === 'immersive-ar') {
          const ok = await ensureLandscapeForAR();
          if (!ok) return;
        }
        xrSessionModeRef.current = sessionMode;
        await baseExperience.enterXRAsync(sessionMode, 'local-floor');

        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => resolve());
        });

        if (xrInitializedRef.current) return;

        const xrCamera = xr.baseExperience.camera;
        const centroid = xrManagerRef.current?.getCentroid();

        if (sessionMode === 'immersive-ar') {
          setIsARSessionActive(true);
          xrManagerRef.current?.onXRReady(xr, sessionMode);
          return;
        }

        xrManagerRef.current?.onXRReady(xr, sessionMode);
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
        <LoadingSpinner visible={isLoading} />
        {arOrientationBlocked && (
          <div
            style={{
              position: 'absolute',
              top: '12px',
              left: '50%',
              transform: 'translateX(-50%)',
              padding: '10px 14px',
              borderRadius: '10px',
              background: 'rgba(15, 23, 42, 0.88)',
              color: '#ECF2F3',
              fontSize: '12px',
              fontWeight: 600,
              zIndex: 8,
              pointerEvents: 'none',
              boxShadow: '0 10px 24px rgba(0,0,0,0.35)',
            }}
          >
            {t('xr.rotateLandscape', 'Rotate device to landscape to start AR')}
          </div>
        )}
        {overlayRootRef.current &&
          isARSessionActive &&
          arOverlayProperties &&
          createPortal(
            <div
              ref={arOverlayPanelRef}
              data-xr-gesture-skip="true"
              style={{
                position: 'fixed',
                top: '16px',
                left: '16px',
                zIndex: 5,
                width: '280px',
                maxWidth: '300px',
                maxHeight: arOverlayMaxHeight ? `${arOverlayMaxHeight}px` : '60vh',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                background: '#ffffff',
                color: '#111827',
                padding: '12px 12px 10px',
                borderRadius: '10px',
                border: '1px solid #e5e7eb',
                boxShadow: '0 12px 28px rgba(15, 23, 42, 0.18)',
                pointerEvents: 'auto',
                fontFamily: 'Inter, system-ui, -apple-system, Segoe UI, sans-serif',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '8px',
                }}
              >
                <div style={{ fontSize: '13px', fontWeight: 700 }}>
                  {t('domains.plots.sections.details', 'Details')}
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
                    color: '#111827',
                    fontSize: '15px',
                    cursor: 'pointer',
                  }}
                  aria-label="Cerrar"
                >
                  ✕
                </button>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '12px',
                  fontWeight: 600,
                  marginBottom: '6px',
                }}
              >
                <span>{t('domains.maps.mapDetails.title', 'Map elements')}</span>
                <button
                  type="button"
                  onClick={() => setArOverlayCollapsed((prev) => !prev)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#111827',
                    fontSize: '14px',
                    cursor: 'pointer',
                  }}
                  aria-label={arOverlayCollapsed ? 'Expandir' : 'Colapsar'}
                >
                  {arOverlayCollapsed ? '▸' : '▾'}
                </button>
              </div>
              {!arOverlayCollapsed && (
                <div
                  style={{
                    flex: 1,
                    minHeight: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    background: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '10px',
                      color: '#6b7280',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      padding: '6px 8px',
                      background: '#f1f5f9',
                      borderBottom: '1px solid #e5e7eb',
                      flexShrink: 0,
                    }}
                  >
                    <span>{t('domains.maps.mapDetails.key', 'Property')}</span>
                    <span>{t('domains.maps.mapDetails.value', 'Value')}</span>
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr',
                      flex: 1,
                      minHeight: 0,
                    }}
                  >
                    {arOverlayPageEntries.length === 0 && (
                      <div style={{ fontSize: '11px', color: '#6b7280', padding: '8px' }}>
                        {t('common.noRows', 'No details available')}
                      </div>
                    )}
                    {arOverlayPageEntries.map(([key, value], index) => (
                      <div
                        key={key}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: '12px',
                          fontSize: '11px',
                          padding: '6px 8px',
                          background: index % 2 === 0 ? '#ffffff' : '#f9fafb',
                          borderBottom: '1px solid #e5e7eb',
                        }}
                      >
                        <span
                          style={{
                            color: '#6b7280',
                            maxWidth: '120px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {key}
                        </span>
                        <span
                          style={{
                            textAlign: 'right',
                            color: '#111827',
                            wordBreak: 'break-word',
                            maxWidth: '150px',
                          }}
                        >
                          {String(value)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {!arOverlayCollapsed && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginTop: '8px',
                    gap: '10px',
                    color: '#6b7280',
                    fontSize: '11px',
                    flexShrink: 0,
                  }}
                >
                  {arOverlayEntries.length > arOverlayItemsPerPage && (
                    <button
                      type="button"
                      onClick={() => setArOverlayPage((prev) => Math.max(0, prev - 1))}
                      disabled={!arOverlayHasPrev}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: arOverlayHasPrev ? '#111827' : '#cbd5f5',
                        fontSize: '13px',
                        cursor: arOverlayHasPrev ? 'pointer' : 'default',
                      }}
                      aria-label="Anterior"
                    >
                      {'<'}
                    </button>
                  )}
                  <span>
                    {arOverlayStart}-{arOverlayEnd} {t('common.of', 'of')} {arOverlayTotal}
                  </span>
                  {arOverlayEntries.length > arOverlayItemsPerPage && (
                    <button
                      type="button"
                      onClick={() =>
                        setArOverlayPage((prev) => Math.min(arOverlayPageCount - 1, prev + 1))
                      }
                      disabled={!arOverlayHasNext}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: arOverlayHasNext ? '#111827' : '#cbd5f5',
                        fontSize: '13px',
                        cursor: arOverlayHasNext ? 'pointer' : 'default',
                      }}
                      aria-label="Siguiente"
                    >
                      {'>'}
                    </button>
                  )}
                </div>
              )}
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
