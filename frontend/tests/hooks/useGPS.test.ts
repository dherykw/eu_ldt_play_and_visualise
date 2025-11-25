// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook, act } from '@testing-library/react';
import { useGPS } from '../../src/hooks/useGPS';

describe('useGPS', () => {
  type OrientationHandler = (
    event: Partial<{
      alpha: number;
      beta: number;
      gamma: number;
      absolute: boolean;
    }>,
  ) => void;

  const mockGeolocation = {
    watchPosition: jest.fn(),
    clearWatch: jest.fn(),
  };

  beforeAll(() => {
    Object.defineProperty(globalThis.navigator, 'geolocation', {
      value: mockGeolocation,
      configurable: true,
    });
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // Shared mock class for DeviceOrientationEvent and permission
  class MockDeviceOrientationEvent {
    public static readonly dummy = true;

    public static readonly requestPermission?: () => Promise<'granted' | 'denied'>;
  }

  it('should update orientation on deviceorientation event', () => {
    const mockEvent = {
      alpha: 10,
      beta: 20,
      gamma: 30,
      absolute: true,
    };
    const devEvt = MockDeviceOrientationEvent as unknown as typeof DeviceOrientationEvent;
    globalThis.DeviceOrientationEvent = devEvt;
    const addEventListenerSpy = jest.spyOn(globalThis, 'addEventListener');
    let orientationHandler: OrientationHandler | undefined;
    addEventListenerSpy.mockImplementation((event, handler) => {
      if (event === 'deviceorientation') {
        orientationHandler = handler as typeof orientationHandler;
      }
    });
    const { result } = renderHook(() => useGPS(true));
    act(() => {
      if (orientationHandler) orientationHandler(mockEvent);
    });
    expect(result.current.orientation?.alpha).toBe(10);
    expect(result.current.orientation?.beta).toBe(20);
    expect(result.current.orientation?.gamma).toBe(30);
    expect(result.current.orientation?.absolute).toBe(true);
    addEventListenerSpy.mockRestore();
  });

  it('should update orientation on deviceorientationabsolute event', () => {
    const mockEvent = {
      alpha: 45,
      beta: 55,
      gamma: 65,
      absolute: false,
    };
    const devEvt = MockDeviceOrientationEvent as unknown as typeof DeviceOrientationEvent;
    globalThis.DeviceOrientationEvent = devEvt;
    // Simulate support for deviceorientationabsolute
    (
      globalThis as unknown as { ondeviceorientationabsolute: unknown }
    ).ondeviceorientationabsolute = null;
    const addEventListenerSpy = jest.spyOn(globalThis, 'addEventListener');
    let orientationHandler: OrientationHandler | undefined;
    addEventListenerSpy.mockImplementation((event, handler) => {
      if (event === 'deviceorientationabsolute') {
        orientationHandler = handler as typeof orientationHandler;
      }
    });
    const { result } = renderHook(() => useGPS(true));
    act(() => {
      if (orientationHandler) orientationHandler(mockEvent);
    });
    expect(result.current.orientation?.alpha).toBe(45);
    expect(result.current.orientation?.beta).toBe(55);
    expect(result.current.orientation?.gamma).toBe(65);
    expect(result.current.orientation?.absolute).toBe(false);
    addEventListenerSpy.mockRestore();
    delete (globalThis as unknown as { ondeviceorientationabsolute?: unknown })
      .ondeviceorientationabsolute;
  });

  it('should set errorOrientation if DeviceOrientationEvent not supported', () => {
    // Simulate missing DeviceOrientationEvent
    const original = globalThis.DeviceOrientationEvent;
    // @ts-expect-error: purposely deleting for test
    delete globalThis.DeviceOrientationEvent;
    const { result } = renderHook(() => useGPS(true));
    expect(result.current.errorOrientation instanceof Error).toBe(true);
    globalThis.DeviceOrientationEvent = original;
  });

  it('should not set up geolocation if disabled', () => {
    const { result } = renderHook(() => useGPS(false));
    expect(mockGeolocation.watchPosition).not.toHaveBeenCalled();
    expect(result.current.currentGPS === null).toBe(true);
    expect(result.current.errorGPS === null).toBe(true);
  });

  it('should set error if geolocation is not supported', () => {
    const original = globalThis.navigator.geolocation;
    // @ts-expect-error: deleting geolocation to simulate unsupported environment
    delete globalThis.navigator.geolocation;
    const { result } = renderHook(() => useGPS(true));
    expect(!!result.current.errorGPS).toBe(true);
    Object.defineProperty(globalThis.navigator, 'geolocation', {
      value: original,
      configurable: true,
    });
  });

  it('should call watchPosition if enabled', () => {
    mockGeolocation.watchPosition.mockReturnValue(1);
    renderHook(() => useGPS(true));
    expect(mockGeolocation.watchPosition).toHaveBeenCalled();
  });

  it('should update currentGPS on success', () => {
    let successCb: (position: GeolocationPosition) => void = () => {};
    mockGeolocation.watchPosition.mockImplementation(
      (success: (position: GeolocationPosition) => void) => {
        successCb = success;
        return 1;
      },
    );
    const { result } = renderHook(() => useGPS(true));
    const position = {
      coords: {
        latitude: 1,
        longitude: 2,
        accuracy: 3,
        altitude: 4,
        altitudeAccuracy: 5,
        heading: 6,
        speed: 7,
      },
    } as GeolocationPosition;
    act(() => {
      successCb(position);
    });
    expect(result.current.currentGPS).toEqual(position.coords);
    expect(result.current.errorGPS === null).toBe(true);
  });

  it('should update errorGPS to 1 (PERMISSION_DENIED)', () => {
    let errorCb: (err: GeolocationPositionError) => void = () => {};
    mockGeolocation.watchPosition.mockImplementation(
      (_: unknown, error: (err: GeolocationPositionError) => void) => {
        errorCb = error;
        return 1;
      },
    );
    const { result } = renderHook(() => useGPS(true));
    const error = { code: 1, message: 'PERMISSION_DENIED' } as GeolocationPositionError;
    act(() => {
      errorCb(error);
    });
    expect(result.current.errorGPS).toEqual(1);
    expect(result.current.currentGPS === null).toBe(true);
  });

  it('should update errorGPS to 2 (POSITION_UNAVAILABLE)', () => {
    let errorCb: (err: GeolocationPositionError) => void = () => {};
    mockGeolocation.watchPosition.mockImplementation(
      (_: unknown, error: (err: GeolocationPositionError) => void) => {
        errorCb = error;
        return 1;
      },
    );
    const { result } = renderHook(() => useGPS(true));
    const error = { code: 2, message: 'POSITION_UNAVAILABLE' } as GeolocationPositionError;
    act(() => {
      errorCb(error);
    });
    expect(result.current.errorGPS).toEqual(2);
    expect(result.current.currentGPS === null).toBe(true);
  });

  it('should update errorGPS to 3 (TIMEOUT)', () => {
    let errorCb: (err: GeolocationPositionError) => void = () => {};
    mockGeolocation.watchPosition.mockImplementation(
      (_: unknown, error: (err: GeolocationPositionError) => void) => {
        errorCb = error;
        return 1;
      },
    );
    const { result } = renderHook(() => useGPS(true));
    const error = { code: 3, message: 'TIMEOUT' } as GeolocationPositionError;
    act(() => {
      errorCb(error);
    });
    expect(result.current.errorGPS).toEqual(3);
    expect(result.current.currentGPS === null).toBe(true);
  });

  it('should clear watch on unmount', () => {
    mockGeolocation.watchPosition.mockReturnValue(42);
    const { unmount } = renderHook(() => useGPS(true));
    unmount();
    expect(mockGeolocation.clearWatch).toHaveBeenCalledWith(42);
  });

  it('should set errorGPS to 2 if geolocation is not supported', () => {
    const originalGeolocation = Object.getOwnPropertyDescriptor(
      globalThis.navigator,
      'geolocation',
    );
    Object.defineProperty(globalThis.navigator, 'geolocation', {
      value: undefined,
      configurable: true,
    });
    const { result } = renderHook(() => useGPS(true));
    expect(result.current.errorGPS).toBe(2);
    if (originalGeolocation) {
      Object.defineProperty(globalThis.navigator, 'geolocation', originalGeolocation);
    }
  });

  it('should remove deviceorientationabsolute event listener on cleanup', () => {
    const devEvt = MockDeviceOrientationEvent as unknown as typeof DeviceOrientationEvent;
    globalThis.DeviceOrientationEvent = devEvt;
    (
      globalThis as unknown as { ondeviceorientationabsolute: unknown }
    ).ondeviceorientationabsolute = null;
    const removeEventListenerSpy = jest.spyOn(globalThis, 'removeEventListener');
    const { unmount } = renderHook(() => useGPS(true));
    unmount();
    expect(removeEventListenerSpy).toHaveBeenCalledWith(
      'deviceorientationabsolute',
      expect.any(Function),
    );
    removeEventListenerSpy.mockRestore();
    delete (globalThis as unknown as { ondeviceorientationabsolute?: unknown })
      .ondeviceorientationabsolute;
  });

  describe('requestOrientationPermission', () => {
    const original = globalThis.DeviceOrientationEvent;
    afterEach(() => {
      globalThis.DeviceOrientationEvent = original;
    });

    it('should resolve true if requestPermission granted', async () => {
      const reqPerm = jest.fn().mockResolvedValue('granted');
      const mockClass = MockDeviceOrientationEvent as unknown as {
        requestPermission: typeof reqPerm;
      };
      mockClass.requestPermission = reqPerm;
      const devEvt = MockDeviceOrientationEvent as unknown as typeof DeviceOrientationEvent;
      globalThis.DeviceOrientationEvent = devEvt;
      const { result } = renderHook(() => useGPS(true));
      await act(async () => {
        const granted = await result.current.requestOrientationPermission();
        expect(granted).toBe(true);
        expect(result.current.errorOrientation === null).toBe(true);
      });
    });

    it('should set errorOrientation if requestPermission denied', async () => {
      const reqPerm = jest.fn().mockResolvedValue('denied');
      const mockClass = MockDeviceOrientationEvent as unknown as {
        requestPermission: typeof reqPerm;
      };
      mockClass.requestPermission = reqPerm;
      const devEvt = MockDeviceOrientationEvent as unknown as typeof DeviceOrientationEvent;
      globalThis.DeviceOrientationEvent = devEvt;
      const { result } = renderHook(() => useGPS(true));
      await act(async () => {
        const granted = await result.current.requestOrientationPermission();
        expect(granted).toBe(false);
        const deniedMsg = result.current.errorOrientation?.message;
        const deniedMatch = deniedMsg && /denied/i.exec(deniedMsg);
        expect(deniedMatch).not.toBeNull();
      });
    });

    it('should set errorOrientation if requestPermission throws', async () => {
      const reqPerm = jest.fn().mockRejectedValue(new Error('fail'));
      const mockClass = MockDeviceOrientationEvent as unknown as {
        requestPermission: typeof reqPerm;
      };
      mockClass.requestPermission = reqPerm;
      const devEvt = MockDeviceOrientationEvent as unknown as typeof DeviceOrientationEvent;
      globalThis.DeviceOrientationEvent = devEvt;
      const { result } = renderHook(() => useGPS(true));
      await act(async () => {
        const granted = await result.current.requestOrientationPermission();
        expect(granted).toBe(false);
        const failMsg = result.current.errorOrientation?.message;
        const failMatch = failMsg && /fail/.exec(failMsg);
        expect(failMatch).not.toBeNull();
      });
    });
  });
});
