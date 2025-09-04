import { useState, useCallback } from 'react';
import html2canvas from 'html2canvas';

const useMapCapture = () => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  const captureMap = useCallback(async (element: HTMLElement | null) => {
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
      setImageUrl(canvas.toDataURL('image/png'));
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
