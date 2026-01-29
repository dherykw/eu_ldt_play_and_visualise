// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MapLayer } from '../models/maps.model';
import { CustomError, IApiService } from '../services/api/IApiService';
import { applyResolutionMultiplier, calculateBaseDimensions } from '../utils/mapExportUtils';
import {
  DATA_TYPE,
  MapsExportFormData,
  RATIO_TYPE,
  RESOLUTION_TYPE,
} from '../utils/mapsExportConst';

export interface UseMapExportParams {
  mapId?: string;
  apiService: IApiService;
  getVisibleLayers: () => MapLayer[];
}

export interface UseMapExportReturn {
  isExporting: boolean;
  exportError: CustomError | null;
  isExportModalOpen: boolean;
  onlyLayers: string[];

  handleExportSubmit: (data: MapsExportFormData) => Promise<void>;
  openExportModal: () => void;
  closeExportModal: () => void;
  clearError: () => void;
}

export function useMapExport({
  mapId,
  apiService,
  getVisibleLayers,
}: UseMapExportParams): UseMapExportReturn {
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<CustomError | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const { t } = useTranslation();

  const onlyLayers: string[] = getVisibleLayers()
    .filter(
      (layer): layer is MapLayer & { layerId: string } =>
        String(layer.configuration.visibility) === 'true' && layer.layerId !== undefined,
    )
    .map((layer) => layer.layerId);

  const handleExportSubmit = async (data: MapsExportFormData) => {
    setIsExporting(true);
    setExportError(null);

    try {
      let url: string;
      let fileName: string;

      if (data.format === DATA_TYPE.GEOJSON) {
        url = `/maps/${mapId}/data?layers=${JSON.stringify(onlyLayers)}`;
        fileName = 'data.json';
      } else {
        const baseDimensions =
          data.width && data.height
            ? { width: data.width, height: data.height }
            : calculateBaseDimensions(data.ratio ?? RATIO_TYPE.ORIGINAL, {
                width: window.innerWidth,
                height: window.innerHeight,
              });
        const finalDimensions = applyResolutionMultiplier(
          baseDimensions,
          data.resolution ?? RESOLUTION_TYPE.ONEX,
        );

        const exportParams = {
          format: data.format.toLowerCase(),
          width: finalDimensions.width,
          height: finalDimensions.height,
          legend: data.addLegend,
          layers: onlyLayers,
        };

        const encodedExportData = JSON.stringify(exportParams);
        url = `/maps/${mapId}/image?exportData=${encodedExportData}`;
        fileName = `map-export.${exportParams.format}`;
      }

      const responseData = await apiService.request<Blob>(url, 'GET', {
        responseFormat: 'blob',
      });

      if (data.format === DATA_TYPE.GEOJSON) {
        if (!responseData.type.includes('application/json')) {
          throw new CustomError(
            `Expected application/json but received: ${responseData.type}`,
            'INVALID_FILE_TYPE',
          );
        }
      } else if (!responseData.type.startsWith('image/')) {
        throw new CustomError(
          `Expected an image but received: ${responseData.type}`,
          'INVALID_FILE_TYPE',
        );
      }

      const downloadUrl = globalThis.URL.createObjectURL(responseData);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.setAttribute('download', fileName);
      const container = document.createDocumentFragment();
      container.appendChild(link);
      link.click();

      link.remove();
      globalThis.URL.revokeObjectURL(downloadUrl);
      setIsExportModalOpen(false);
    } catch (error) {
      let errorMessage: CustomError;
      if (error instanceof CustomError) {
        errorMessage = error;
      } else if (error instanceof Error) {
        errorMessage = new CustomError(t('domains.maps.export.errorImage'), 'API_CALL_ERROR');
      } else {
        errorMessage = new CustomError('An unknown error occurred', 'UNKNOWN_ERROR');
      }
      setExportError(errorMessage);
    } finally {
      setIsExporting(false);
    }
  };

  return {
    isExporting,
    exportError,
    isExportModalOpen,
    onlyLayers,
    handleExportSubmit,
    openExportModal: () => setIsExportModalOpen(true),
    closeExportModal: () => setIsExportModalOpen(false),
    clearError: () => setExportError(null),
  };
}
