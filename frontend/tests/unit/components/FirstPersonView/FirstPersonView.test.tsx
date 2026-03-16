// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '../../xr/setup-babylon-mocks';
import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { createRef } from 'react';
import {
  FirstPersonView,
  FirstPersonViewHandle,
} from '../../../../src/components/FirstPersonView/FirstPersonView';

jest.mock('../../../../src/xr/core/XRManager', () => {
  return jest.fn().mockImplementation(() => ({
    setARDomOverlayElement: jest.fn(),
    updateCulling: jest.fn(),
    updateUIPanel: jest.fn(),
    updateCamera: jest.fn(),
    pickInteractiveMeshFromScreenPoint: jest.fn((x, y) => {
      if (x > 50 && y > 50) {
        return {
          metadata: {
            featureProperties: { name: 'Test Feature', id: '123' },
          },
        };
      }
      return null;
    }),
    clearSelection: jest.fn(),
    loadGeoJSON: jest.fn().mockResolvedValue(undefined),
    updateGeoData: jest.fn().mockResolvedValue(undefined),
    setOnSceneReady: jest.fn((callback) => {
      setTimeout(() => callback?.(), 10);
    }),
    setXRLoadingVisible: jest.fn(),
    onXRReady: jest.fn(),
    dispose: jest.fn(),
    getCentroid: jest.fn(() => ({ x: 10, y: 0, z: 20 })),
    getUIPanel: jest.fn(() => ({
      setFeatureProperties: jest.fn(),
      setPanelVisible: jest.fn(),
    })),
    setVRMeshSelectionCallback: jest.fn(),
    setVoiceCommandCallback: jest.fn(),
    startVoiceRecognition: jest.fn(),
    teleportToLastTarget: jest.fn(),
    rotateYaw: jest.fn(),
    handleXRSessionEnded: jest.fn(),
  }));
});

jest.mock('../../../../src/xr/core/performance/PerformanceMonitor', () => {
  return jest.fn();
});

jest.mock('../../../../src/xr/components/LoadingSpinner', () => {
  return jest.fn(({ visible }: { visible: boolean }) => (
    <div data-testid="loading-spinner" style={{ display: visible ? 'block' : 'none' }} />
  ));
});

const mockIsSessionSupported = jest.fn(() => Promise.resolve(true));
Object.defineProperty(navigator, 'xr', {
  value: {
    isSessionSupported: mockIsSessionSupported,
  },
  configurable: true,
  writable: true,
});

describe('FirstPersonView', () => {
  const getXRManagerMockInstance = (): Record<string, jest.Mock> | undefined => {
    const XRManagerMock = jest.requireMock('../../../../src/xr/core/XRManager');
    const lastResult = XRManagerMock.mock.results[XRManagerMock.mock.results.length - 1];
    return lastResult?.value as Record<string, jest.Mock> | undefined;
  };

  const waitForXRManagerReady = async (): Promise<Record<string, jest.Mock>> => {
    await waitFor(() => {
      expect(getXRManagerMockInstance()).toBeDefined();
    });

    return getXRManagerMockInstance() as Record<string, jest.Mock>;
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders and initializes Babylon engine with canvas', async () => {
    const geoData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', geometry: { type: 'Point', coordinates: [0, 0] }, properties: {} },
      ],
    };

    const ref = createRef<FirstPersonViewHandle>();
    let container: HTMLElement = document.createElement('div');
    await act(async () => {
      const result = render(
        <FirstPersonView
          width="100%"
          height="600px"
          antialias
          geoData={geoData}
          onError={jest.fn()}
          ref={ref}
        />,
      );
      container = result.container;
    });

    expect(container.querySelector('canvas')).toBeInTheDocument();
    expect(ref.current?.initXR).toBeDefined();
    expect(ref.current?.clearSelection).toBeDefined();
  });

  it('handles canvas click events and triggers feature selection', async () => {
    const geoData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [],
    };

    const onFeatureClick = jest.fn();
    const ref = createRef<FirstPersonViewHandle>();

    let container: HTMLElement = document.createElement('div');
    await act(async () => {
      const result = render(
        <FirstPersonView
          width="800px"
          height="600px"
          antialias
          geoData={geoData}
          onError={jest.fn()}
          onFeatureClick={onFeatureClick}
          xrSessionMode="immersive-vr"
          ref={ref}
        />,
      );
      container = result.container;
    });

    const canvas = container.querySelector('canvas') as HTMLCanvasElement;
    expect(canvas).toBeInTheDocument();

    await waitForXRManagerReady();
    fireEvent.click(canvas, { clientX: 150, clientY: 150 });

    expect(onFeatureClick).toHaveBeenCalledWith({ name: 'Test Feature', id: '123' });
  });

  it('filters VR-specific properties before calling onFeatureClick', async () => {
    const geoData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [],
    };

    const onFeatureClick = jest.fn();

    let container: HTMLElement = document.createElement('div');
    await act(async () => {
      const result = render(
        <FirstPersonView
          width="800px"
          height="600px"
          antialias
          geoData={geoData}
          onError={jest.fn()}
          onFeatureClick={onFeatureClick}
          xrSessionMode="immersive-vr"
          ref={createRef()}
        />,
      );
      container = result.container;
    });

    const mockXRManagerInstance = await waitForXRManagerReady();
    mockXRManagerInstance.pickInteractiveMeshFromScreenPoint.mockReturnValue({
      metadata: {
        featureProperties: {
          name: 'Filtered Feature',
          id: 'abc',
          vr_color: '#ff0000',
          vr_height: 42,
          height: 12,
        },
      },
    });

    const canvas = container.querySelector('canvas') as HTMLCanvasElement;
    fireEvent.click(canvas, { clientX: 150, clientY: 150 });

    expect(onFeatureClick).toHaveBeenCalledWith({
      name: 'Filtered Feature',
      id: 'abc',
      height: 12,
    });
    expect(onFeatureClick).not.toHaveBeenCalledWith(
      expect.objectContaining({
        vr_color: expect.anything(),
      }),
    );
  });

  it('updates GeoJSON data on prop change and calls updateGeoData', async () => {
    const initialGeoData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [0, 0] },
          properties: { id: '1' },
        },
      ],
    };

    const updatedGeoData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [10, 10] },
          properties: { id: '2' },
        },
      ],
    };

    const ref = createRef<FirstPersonViewHandle>();

    const renderResult = render(
      <FirstPersonView
        width="100%"
        height="100%"
        antialias
        geoData={initialGeoData}
        onError={jest.fn()}
        ref={ref}
      />,
    );
    const mockXRManagerInstance = await waitForXRManagerReady();

    await waitFor(
      () => {
        expect(mockXRManagerInstance.loadGeoJSON).toHaveBeenCalledWith(initialGeoData);
      },
      { timeout: 100 },
    );

    act(() => {
      renderResult.rerender(
        <FirstPersonView
          width="100%"
          height="100%"
          antialias
          geoData={updatedGeoData}
          onError={jest.fn()}
          ref={ref}
        />,
      );
    });

    await waitFor(
      () => {
        expect(mockXRManagerInstance.updateGeoData).toHaveBeenCalledWith(updatedGeoData);
      },
      { timeout: 100 },
    );
  });

  it('handles window events: resize and orientationchange', async () => {
    let container: HTMLElement = document.createElement('div');
    await act(async () => {
      const result = render(
        <FirstPersonView
          width="100%"
          height="100%"
          antialias
          geoData={{ type: 'FeatureCollection', features: [] }}
          onError={jest.fn()}
          ref={createRef()}
        />,
      );
      container = result.container;
    });

    fireEvent(window, new Event('resize'));
    fireEvent(window, new Event('orientationchange'));

    expect(container.querySelector('canvas')).toBeInTheDocument();
  });

  it('handles multiple rapid clicks with debounce', async () => {
    const onFeatureClick = jest.fn();
    let container: HTMLElement = document.createElement('div');
    await act(async () => {
      const result = render(
        <FirstPersonView
          width="800px"
          height="600px"
          antialias
          geoData={{ type: 'FeatureCollection', features: [] }}
          onError={jest.fn()}
          onFeatureClick={onFeatureClick}
          xrSessionMode="immersive-vr"
          ref={createRef()}
        />,
      );
      container = result.container;
    });

    const canvas = container.querySelector('canvas') as HTMLCanvasElement;

    await waitForXRManagerReady();
    fireEvent.click(canvas, { clientX: 100, clientY: 100 });
    fireEvent.click(canvas, { clientX: 100, clientY: 100 });
    fireEvent.click(canvas, { clientX: 100, clientY: 100 });

    expect(onFeatureClick).toHaveBeenCalled();
  });

  it('calls clearSelection through ref handle', async () => {
    const ref = createRef<FirstPersonViewHandle>();
    await act(async () => {
      render(
        <FirstPersonView
          width="100%"
          height="600px"
          antialias
          geoData={{ type: 'FeatureCollection', features: [] }}
          onError={jest.fn()}
          ref={ref}
        />,
      );
    });

    const mockXRManagerInstance = await waitForXRManagerReady();

    ref.current?.clearSelection();

    expect(mockXRManagerInstance.clearSelection).toHaveBeenCalled();
  });

  it('registers XR session ended callback when initXR is called', async () => {
    const ref = createRef<FirstPersonViewHandle>();
    const WebXRMock = jest.requireMock('@babylonjs/core/XR/webXRDefaultExperience');
    const onXRSessionEndedAdd = jest.fn();
    const mockXRHelper = {
      baseExperience: {
        sessionManager: {
          onXRSessionEnded: {
            add: onXRSessionEndedAdd,
          },
        },
        enterXRAsync: jest.fn().mockResolvedValue(undefined),
      },
      dispose: jest.fn(),
    };

    WebXRMock.WebXRDefaultExperience.CreateAsync.mockResolvedValue(mockXRHelper);

    await act(async () => {
      render(
        <FirstPersonView
          width="100%"
          height="600px"
          antialias
          geoData={{ type: 'FeatureCollection', features: [] }}
          onError={jest.fn()}
          xrSessionMode="immersive-vr"
          ref={ref}
        />,
      );
    });

    await waitForXRManagerReady();
    await act(async () => {
      await ref.current?.initXR();
    });

    await waitFor(() => {
      expect(onXRSessionEndedAdd).toHaveBeenCalled();
    });

    const mockXRManagerInstance = await waitForXRManagerReady();
    expect(mockXRManagerInstance.onXRReady).toHaveBeenCalledWith(mockXRHelper, 'immersive-vr');
  });

  it('activates AR session and sets VR mesh selection callback when sessionMode is immersive-ar', async () => {
    const ref = createRef<FirstPersonViewHandle>();
    const WebXRMock = jest.requireMock('@babylonjs/core/XR/webXRDefaultExperience');
    const onXRSessionEndedAdd = jest.fn();
    const enableFeature = jest.fn();
    const enterXRAsync = jest.fn().mockResolvedValue(undefined);
    const mockXRHelper = {
      baseExperience: {
        featuresManager: {
          getEnabledFeatures: jest.fn(() => []),
          enableFeature,
        },
        sessionManager: {
          onXRSessionEnded: {
            add: onXRSessionEndedAdd,
          },
        },
        enterXRAsync,
      },
      dispose: jest.fn(),
    };

    WebXRMock.WebXRDefaultExperience.CreateAsync.mockResolvedValue(mockXRHelper);

    await act(async () => {
      render(
        <FirstPersonView
          width="100%"
          height="600px"
          antialias
          geoData={{ type: 'FeatureCollection', features: [] }}
          onError={jest.fn()}
          xrSessionMode="immersive-ar"
          ref={ref}
        />,
      );
    });

    const mockXRManagerInstance = await waitForXRManagerReady();

    await waitForXRManagerReady();
    await act(async () => {
      await ref.current?.initXR();
    });

    await waitFor(() => {
      expect(enableFeature).toHaveBeenCalledWith(
        'xr-dom-overlay',
        'latest',
        expect.objectContaining({
          supressXRSelectEvents: false,
        }),
      );
      expect(mockXRManagerInstance.onXRReady).toHaveBeenCalledWith(mockXRHelper, 'immersive-ar');
      expect(mockXRManagerInstance.setVRMeshSelectionCallback).toHaveBeenCalled();
    });

    expect(enableFeature.mock.invocationCallOrder[0]).toBeLessThan(
      enterXRAsync.mock.invocationCallOrder[0],
    );
  });

  it('does not enable DOM overlay feature again when it is already enabled', async () => {
    const ref = createRef<FirstPersonViewHandle>();
    const WebXRMock = jest.requireMock('@babylonjs/core/XR/webXRDefaultExperience');
    const enableFeature = jest.fn();
    const enterXRAsync = jest.fn().mockResolvedValue(undefined);
    const mockXRHelper = {
      baseExperience: {
        featuresManager: {
          getEnabledFeatures: jest.fn(() => ['xr-dom-overlay']),
          enableFeature,
        },
        sessionManager: {
          onXRSessionEnded: {
            add: jest.fn(),
          },
        },
        enterXRAsync,
      },
      dispose: jest.fn(),
    };

    WebXRMock.WebXRDefaultExperience.CreateAsync.mockResolvedValue(mockXRHelper);

    await act(async () => {
      render(
        <FirstPersonView
          width="100%"
          height="600px"
          antialias
          geoData={{ type: 'FeatureCollection', features: [] }}
          onError={jest.fn()}
          xrSessionMode="immersive-ar"
          ref={ref}
        />,
      );
    });

    await waitForXRManagerReady();
    await act(async () => {
      await ref.current?.initXR();
    });

    expect(enableFeature).not.toHaveBeenCalled();
    expect(enterXRAsync).toHaveBeenCalledWith('immersive-ar', 'local-floor');
  });

  it('starts AR session even when featuresManager is unavailable', async () => {
    const ref = createRef<FirstPersonViewHandle>();
    const WebXRMock = jest.requireMock('@babylonjs/core/XR/webXRDefaultExperience');
    const enterXRAsync = jest.fn().mockResolvedValue(undefined);
    const mockXRHelper = {
      baseExperience: {
        sessionManager: {
          onXRSessionEnded: {
            add: jest.fn(),
          },
        },
        enterXRAsync,
      },
      dispose: jest.fn(),
    };

    WebXRMock.WebXRDefaultExperience.CreateAsync.mockResolvedValue(mockXRHelper);

    await act(async () => {
      render(
        <FirstPersonView
          width="100%"
          height="600px"
          antialias
          geoData={{ type: 'FeatureCollection', features: [] }}
          onError={jest.fn()}
          xrSessionMode="immersive-ar"
          ref={ref}
        />,
      );
    });

    await waitForXRManagerReady();
    await act(async () => {
      await ref.current?.initXR();
    });

    expect(enterXRAsync).toHaveBeenCalledWith('immersive-ar', 'local-floor');
  });

  it('sets up voice command callback with teleport, turn-left, and turn-right commands in VR mode', async () => {
    const ref = createRef<FirstPersonViewHandle>();
    const WebXRMock = jest.requireMock('@babylonjs/core/XR/webXRDefaultExperience');

    const onXRSessionEndedAdd = jest.fn();
    const mockXRHelper = {
      baseExperience: {
        sessionManager: {
          onXRSessionEnded: {
            add: onXRSessionEndedAdd,
          },
        },
        enterXRAsync: jest.fn().mockResolvedValue(undefined),
        camera: {
          parent: {
            position: { set: jest.fn(), x: 0, y: 0, z: 0 },
          },
        },
      },
      dispose: jest.fn(),
    };

    WebXRMock.WebXRDefaultExperience.CreateAsync.mockResolvedValue(mockXRHelper);

    await act(async () => {
      render(
        <FirstPersonView
          width="100%"
          height="600px"
          antialias
          geoData={{ type: 'FeatureCollection', features: [] }}
          onError={jest.fn()}
          xrSessionMode="immersive-vr"
          ref={ref}
        />,
      );
    });

    const mockXRManagerInstance = await waitForXRManagerReady();

    await waitForXRManagerReady();
    await act(async () => {
      await ref.current?.initXR();
    });

    await waitFor(() => {
      expect(mockXRManagerInstance.setVoiceCommandCallback).toHaveBeenCalled();
      expect(mockXRManagerInstance.startVoiceRecognition).toHaveBeenCalled();
    });

    const voiceCallback = mockXRManagerInstance.setVoiceCommandCallback.mock.calls[0][0];

    voiceCallback('teleport');
    expect(mockXRManagerInstance.teleportToLastTarget).toHaveBeenCalled();

    voiceCallback('turn-left');
    expect(mockXRManagerInstance.rotateYaw).toHaveBeenCalledWith(-Math.PI / 6);

    voiceCallback('turn-right');
    expect(mockXRManagerInstance.rotateYaw).toHaveBeenCalledWith(Math.PI / 6);
  });

  it('initializes XR session and sets xrInitializedRef to true when toggleXRSession is called in VR mode', async () => {
    const ref = createRef<FirstPersonViewHandle>();
    const WebXRMock = jest.requireMock('@babylonjs/core/XR/webXRDefaultExperience');
    const BabylonCoreMock = jest.requireMock('@babylonjs/core');

    const mockSetPosition = jest.fn();
    const mockRig = {
      position: { set: mockSetPosition, x: 0, y: 0, z: 0 },
    };

    // Make the rig an instance of TransformNode
    Object.setPrototypeOf(mockRig, BabylonCoreMock.TransformNode.prototype);

    const mockXRHelper = {
      baseExperience: {
        sessionManager: {
          session: null,
          onXRSessionEnded: {
            add: jest.fn(),
          },
        },
        enterXRAsync: jest.fn().mockResolvedValue(undefined),
        camera: {
          parent: mockRig,
        },
      },
      dispose: jest.fn(),
    };

    WebXRMock.WebXRDefaultExperience.CreateAsync.mockResolvedValue(mockXRHelper);

    await act(async () => {
      render(
        <FirstPersonView
          width="100%"
          height="600px"
          antialias
          geoData={{ type: 'FeatureCollection', features: [] }}
          onError={jest.fn()}
          xrSessionMode="immersive-vr"
          ref={ref}
        />,
      );
    });

    const mockXRManagerInstance = await waitForXRManagerReady();
    mockXRManagerInstance.getCentroid.mockReturnValue({ x: 100, y: 0, z: 200 });

    await waitForXRManagerReady();
    await act(async () => {
      await ref.current?.initXR();
    });

    await act(async () => {
      await ref.current?.toggleXRSession();
    });

    await waitFor(() => {
      expect(mockXRHelper.baseExperience.enterXRAsync).toHaveBeenCalledWith(
        'immersive-vr',
        'local-floor',
      );
      expect(mockSetPosition).toHaveBeenCalledWith(100, 0, 200);
    });
  });

  it('successfully locks orientation to landscape for AR mode when viewport transitions from portrait to landscape', async () => {
    const ref = createRef<FirstPersonViewHandle>();
    const WebXRMock = jest.requireMock('@babylonjs/core/XR/webXRDefaultExperience');

    let isPortrait = true;
    const mockLock = jest.fn(async () => {
      isPortrait = false;
    });

    const mockOrientation = {
      lock: mockLock,
      type: 'portrait-primary',
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    };

    Object.defineProperty(window.screen, 'orientation', {
      value: mockOrientation,
      configurable: true,
      writable: true,
    });

    Object.defineProperty(window, 'visualViewport', {
      value: {
        get height() {
          return isPortrait ? 800 : 400;
        },
        get width() {
          return isPortrait ? 400 : 800;
        },
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
      },
      configurable: true,
      writable: true,
    });

    const mockXRHelper = {
      baseExperience: {
        sessionManager: {
          onXRSessionEnded: {
            add: jest.fn(),
          },
        },
        enterXRAsync: jest.fn().mockResolvedValue(undefined),
      },
      dispose: jest.fn(),
    };

    WebXRMock.WebXRDefaultExperience.CreateAsync.mockResolvedValue(mockXRHelper);

    await act(async () => {
      render(
        <FirstPersonView
          width="100%"
          height="600px"
          antialias
          geoData={{ type: 'FeatureCollection', features: [] }}
          onError={jest.fn()}
          xrSessionMode="immersive-ar"
          ref={ref}
        />,
      );
    });

    await waitForXRManagerReady();
    await act(async () => {
      await ref.current?.initXR();
    });

    expect(mockLock).toHaveBeenCalledWith('landscape');

    await waitFor(() => {
      expect(mockXRHelper.baseExperience.enterXRAsync).toHaveBeenCalledWith(
        'immersive-ar',
        'local-floor',
      );
    });
  });
});
