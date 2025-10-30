// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { renderHook, act, waitFor } from '@testing-library/react';
import html2canvas from 'html2canvas';
import useMapCapture from '../../../src/hooks/useMapCapture';

// Mock html2canvas
jest.mock('html2canvas', () => ({
  __esModule: true,
  default: jest.fn(
    () =>
      // eslint-disable-next-line implicit-arrow-linebreak
      Promise.resolve({
        toBlob: (cb: (b: Blob | null) => void) => {
          cb(new Blob(['fake-bytes'], { type: 'image/jpeg' }));
        },
      }),
    // eslint-disable-next-line function-paren-newline
  ),
}));

describe('useMapCapture', () => {
  let mockAttributionDetailsElement: HTMLDetailsElement;
  let mockAttributionInnerElement: HTMLElement;
  let frSpy: jest.SpyInstance;

  beforeEach(() => {
    // Reset mocks before each test
    (html2canvas as jest.Mock).mockClear();

    frSpy = jest.spyOn(window, 'FileReader').mockImplementation((): FileReader => {
      const mock: FileReader = {
        readyState: 2,
        error: null,
        result: null,

        onload: null,
        onerror: null,
        onabort: null,
        onloadstart: null,
        onloadend: null,
        onprogress: null,
        abort(): void {},
        readAsArrayBuffer(): void {},
        readAsBinaryString(): void {},
        readAsText(): void {},

        readAsDataURL(this: FileReader): void {
          Object.defineProperty(this, 'result', {
            value: 'data:image/jpeg;base64,TEST_DATA',
            configurable: true,
          });

          const ev = new ProgressEvent('load');
          this.onload?.(ev as unknown as ProgressEvent<FileReader>);
        },

        // EventTarget mínimos
        addEventListener(): void {},
        removeEventListener(): void {},
        dispatchEvent(): boolean {
          return true;
        },
        EMPTY: 0,
        LOADING: 1,
        DONE: 2,
      };
      return mock;
    });

    // Mock document.querySelector for attribution elements
    mockAttributionDetailsElement = {
      open: false,
      style: {},
    } as HTMLDetailsElement;
    mockAttributionInnerElement = {
      style: {
        display: '',
        opacity: '',
        visibility: '',
      },
    } as HTMLElement;

    jest.spyOn(document, 'querySelector').mockImplementation((selector: string) => {
      if (selector === '.maplibregl-ctrl-attrib') {
        return mockAttributionDetailsElement;
      }
      if (selector === '.maplibregl-ctrl-attrib-inner') {
        return mockAttributionInnerElement;
      }
      return null;
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should return initial state correctly', () => {
    const { result } = renderHook(() => useMapCapture());

    expect(result.current.imageUrl).toBeNull();
    expect(result.current.isCapturing).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('should set error when element to capture is null', async () => {
    const { result } = renderHook(() => useMapCapture());

    await act(async () => {
      await result.current.captureMap(null, 2000000);
    });

    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.error?.message).toBe('Element to capture is null.');
    expect(result.current.isCapturing).toBe(false);
    expect(result.current.imageUrl).toBeNull();
    expect(html2canvas).not.toHaveBeenCalled();
  });

  it('should capture map successfully and update state', async () => {
    const { result } = renderHook(() => useMapCapture());
    const mockElement = document.createElement('div');

    await act(async () => {
      await result.current.captureMap(mockElement, 2000000);
    });

    await waitFor(() => {
      expect(result.current.isCapturing).toBe(false);
    });

    expect(html2canvas).toHaveBeenCalledWith(mockElement, { useCORS: true, scale: 1 });
    expect(result.current.imageUrl).toBe('data:image/jpeg;base64,TEST_DATA');
    expect(result.current.error).toBeNull();
    expect(frSpy).toHaveBeenCalled();
  });

  it('should set isCapturing to true during capture and false after completion', async () => {
    const { result } = renderHook(() => useMapCapture());
    const mockElement = document.createElement('div');

    let resolveHtml2Canvas: (value: unknown) => void;
    (html2canvas as jest.Mock).mockImplementationOnce(() => {
      const promise = new Promise((resolve) => {
        resolveHtml2Canvas = resolve;
      });
      return promise;
    });

    act(() => {
      result.current.captureMap(mockElement, 2000000);
    });

    expect(result.current.isCapturing).toBe(true);

    await act(async () => {
      resolveHtml2Canvas({
        toDataURL: jest.fn(() => 'data:image/png;base64,mocked-image-data'),
      });
    });

    await waitFor(() => {
      expect(result.current.isCapturing).toBe(false);
    });
  });

  it('should handle html2canvas error and set error state', async () => {
    const { result } = renderHook(() => useMapCapture());
    const mockElement = document.createElement('div');
    const mockError = new Error('Failed to capture');

    (html2canvas as jest.Mock).mockRejectedValueOnce(mockError);

    await act(async () => {
      await result.current.captureMap(mockElement, 2000000);
    });

    await waitFor(() => {
      expect(result.current.isCapturing).toBe(false);
    });

    expect(result.current.error).toEqual(mockError);
    expect(result.current.imageUrl).toBeNull();
  });

  it('should open and restore attribution details element state', async () => {
    const { result } = renderHook(() => useMapCapture());
    const mockElement = document.createElement('div');

    mockAttributionDetailsElement.open = false; // Initial state

    await act(async () => {
      await result.current.captureMap(mockElement, 2000000);
    });

    await waitFor(() => {
      expect(result.current.isCapturing).toBe(false);
    });

    expect(mockAttributionDetailsElement.open).toBe(false); // Should be restored to original state
  });

  it('should modify and restore attribution inner element styles', async () => {
    const { result } = renderHook(() => useMapCapture());
    const mockElement = document.createElement('div');

    mockAttributionInnerElement.style.display = 'none';
    mockAttributionInnerElement.style.opacity = '0.5';

    await act(async () => {
      await result.current.captureMap(mockElement, 2000000);
    });

    await waitFor(() => {
      expect(result.current.isCapturing).toBe(false);
    });

    expect(mockAttributionInnerElement.style.display).toBe('none');
    expect(mockAttributionInnerElement.style.opacity).toBe('0.5');
  });

  it('should restore attribution elements even if html2canvas fails', async () => {
    const { result } = renderHook(() => useMapCapture());
    const mockElement = document.createElement('div');
    const mockError = new Error('Capture failed during test');

    (html2canvas as jest.Mock).mockRejectedValueOnce(mockError);

    mockAttributionDetailsElement.open = true;
    mockAttributionInnerElement.style.display = 'flex';
    mockAttributionInnerElement.style.opacity = '0.8';

    await act(async () => {
      await result.current.captureMap(mockElement, 2000000);
    });

    await waitFor(() => {
      expect(result.current.isCapturing).toBe(false);
    });

    expect(result.current.error).toEqual(mockError);
    expect(mockAttributionDetailsElement.open).toBe(true);
    expect(mockAttributionInnerElement.style.display).toBe('flex');
    expect(mockAttributionInnerElement.style.opacity).toBe('0.8');
  });
});
