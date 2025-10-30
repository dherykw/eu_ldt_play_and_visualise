// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 */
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
    let attributionButtonElement: HTMLElement | null = null;
    let controlGroups: NodeListOf<HTMLElement> | null = null;
    let logoControl: HTMLElement | null = null;
    let zoomLevelIndicatorElement: HTMLElement | null = null;

    let originalDetailsOpenState: boolean | null = null;
    let originalInnerDisplay = '';
    let originalInnerOpacity = '';
    let originalAttributionButtonDisplay = '';
    const originalControlGroupDisplays: string[] = [];
    let originalLogoControlDisplay = '';
    let originalZoomLevelIndicatorDisplay = '';

    try {
      attributionDetailsElement = document.querySelector('.maplibregl-ctrl-attrib');
      attributionInnerElement = document.querySelector('.maplibregl-ctrl-attrib-inner');
      attributionButtonElement = document.querySelector('.maplibregl-ctrl-attrib-button');
      controlGroups = element.querySelectorAll('.maplibregl-ctrl-group');
      logoControl = element.querySelector('.maplibregl-ctrl-logo');
      zoomLevelIndicatorElement = document.querySelector('.map-zoom-level-indicator');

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

      if (attributionButtonElement) {
        originalAttributionButtonDisplay = attributionButtonElement.style.display;
        attributionButtonElement.style.display = 'none';
      }

      if (controlGroups) {
        controlGroups.forEach((g) => {
          const groupCopy = g;
          originalControlGroupDisplays.push(groupCopy.style.display);
          groupCopy.style.display = 'none';
        });
      }

      if (logoControl) {
        originalLogoControlDisplay = logoControl.style.display;
        logoControl.style.display = 'none';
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
      if (attributionButtonElement) {
        attributionButtonElement.style.display = originalAttributionButtonDisplay;
      }
      if (controlGroups) {
        controlGroups.forEach((group, index) => {
          const groupElement = group;
          groupElement.style.display = originalControlGroupDisplays[index];
        });
      }
      if (logoControl) {
        logoControl.style.display = originalLogoControlDisplay;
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
