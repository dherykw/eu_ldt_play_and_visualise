import { useState, useCallback } from 'react';
import html2canvas from 'html2canvas';

function blobToDataURL(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

const QUALITY_STEPS = [1, 0.8, 0.75, 0.7, 0.65, 0.6];

function estimatedJsonBytesForBlob(blobSize: number, mimePrefixLen = 23) {
  const b64Len = 4 * Math.ceil(blobSize / 3);
  return mimePrefixLen + b64Len + 2;
}

async function canvasToSizedJpeg(canvas: HTMLCanvasElement, maxBytes: number): Promise<Blob> {
  // eslint-disable-next-line no-restricted-syntax
  for (const q of QUALITY_STEPS) {
    // eslint-disable-next-line no-await-in-loop
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/jpeg', q);
    });
    const estimatedJson = estimatedJsonBytesForBlob(blob.size);
    if (estimatedJson <= maxBytes) return blob;
  }
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/jpeg', 0.5);
  });
}

const useMapCapture = () => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  const captureMap = useCallback(async (element: HTMLElement | null, maxBytes: number) => {
    if (!element) {
      setError(new Error('Element to capture is null.'));
      return;
    }

    setIsCapturing(true);
    setError(null);
    setImageUrl(null);

    let attributionDetailsElement: HTMLDetailsElement | null = null;
    let attributionInnerElement: HTMLElement | null = null;
    let originalDetailsOpenState: boolean | null = null;
    let originalInnerDisplay: string = '';
    let originalInnerOpacity: string = '';
    let zoomControlsContainerElement: HTMLElement | null = null;
    let zoomLevelIndicatorElement: HTMLElement | null = null;
    let originalZoomControlsContainerDisplay: string = '';
    let originalZoomLevelIndicatorDisplay: string = '';

    try {
      attributionDetailsElement = document.querySelector(
        '.maplibregl-ctrl-attrib',
      ) as HTMLDetailsElement;
      attributionInnerElement = document.querySelector(
        '.maplibregl-ctrl-attrib-inner',
      ) as HTMLElement;

      zoomControlsContainerElement = document.querySelector(
        '.maplibregl-ctrl-group',
      ) as HTMLElement;
      zoomLevelIndicatorElement = document.querySelector(
        '.map-zoom-level-indicator',
      ) as HTMLElement;

      if (attributionDetailsElement) {
        originalDetailsOpenState = attributionDetailsElement.open;
        attributionDetailsElement.open = true;
      }

      if (attributionInnerElement) {
        originalInnerDisplay = attributionInnerElement.style.display;
        originalInnerOpacity = attributionInnerElement.style.opacity;

        attributionInnerElement.style.display = 'block';
        attributionInnerElement.style.visibility = 'visible';
        attributionInnerElement.style.opacity = '1';
      }

      if (zoomControlsContainerElement) {
        originalZoomControlsContainerDisplay = zoomControlsContainerElement.style.display;
        zoomControlsContainerElement.style.display = 'none';
      }

      if (zoomLevelIndicatorElement) {
        originalZoomLevelIndicatorDisplay = zoomLevelIndicatorElement.style.display;
        zoomLevelIndicatorElement.style.display = 'none';
      }

      const canvas = await html2canvas(element, {
        useCORS: true,
        scale: 1,
      });

      const blob = await canvasToSizedJpeg(canvas, maxBytes);

      const dataUrl = await blobToDataURL(blob);
      setImageUrl(dataUrl);
    } catch (err) {
      setError(err as Error);
    } finally {
      if (attributionDetailsElement && originalDetailsOpenState !== null) {
        attributionDetailsElement.open = originalDetailsOpenState;
      }
      if (attributionInnerElement) {
        attributionInnerElement.style.display = originalInnerDisplay;
        attributionInnerElement.style.opacity = originalInnerOpacity;
      }
      if (zoomControlsContainerElement) {
        zoomControlsContainerElement.style.display = originalZoomControlsContainerDisplay;
      }
      if (zoomLevelIndicatorElement) {
        zoomLevelIndicatorElement.style.display = originalZoomLevelIndicatorDisplay;
      }
      setIsCapturing(false);
    }
  }, []);
  return { imageUrl, captureMap, isCapturing, error };
};

export default useMapCapture;
