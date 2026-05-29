// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { buildErrorMessage } from '../crud/crud.utils';
import { CustomError, IApiService } from '../services/api/IApiService';

export interface ExportParams {
  format: string;
  width: number;
  height: number;
  legend: boolean;
  layers?: string[];
}

export const DEFAULT_EXPORT_CONFIG: Omit<ExportParams, 'layers'> = {
  format: 'png',
  width: 1920,
  height: 1080,
  legend: true,
};

export interface Category {
  id: string;
  name: string;
  description?: string;
  lifecycleStatus: string;
  isRoot: boolean;
  parentId: string | null;
}

export interface PublishFormData {
  name: string;
  description: string;
  categories: string[];
  licence: string;
  price?: string;
}

export interface PublishResponse {
  success: boolean;
  message?: string;
  publishedId?: string;
}

export interface UsePublishParams {
  resourceType: 'maps' | 'plots' | 'instances';
  resourceId?: string;
  apiService: IApiService;
  exportConfig?: ExportParams;
  onSuccess?: (message?: string) => void;
}

export interface UsePublishReturn {
  isPublishing: boolean;
  publishError: CustomError | null;
  isPublishModalOpen: boolean;
  categories: Category[];
  loadingCategories: boolean;

  handlePublishSubmit: (data: PublishFormData) => Promise<void>;
  openPublishModal: () => void;
  closePublishModal: () => void;
  clearError: () => void;
}

export function usePublish({
  resourceType,
  resourceId,
  apiService,
  exportConfig,
  onSuccess,
}: UsePublishParams): UsePublishReturn {
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState<CustomError | null>(null);
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const { t } = useTranslation();

  const fetchCategories = useCallback(async () => {
    setLoadingCategories(true);
    try {
      const response = await apiService.request<Category[]>('/marketplace/categories', 'GET');
      setCategories(response ?? []);
    } catch (error) {
      setCategories([]);
      const baseMessage = t('common.publish.categoriesError');
      const enrichedMessage = buildErrorMessage(error, baseMessage, t);
      setPublishError(new CustomError(enrichedMessage, 'FETCH_CATEGORIES_ERROR'));
    } finally {
      setLoadingCategories(false);
    }
  }, [apiService, t]);

  useEffect(() => {
    if (isPublishModalOpen) {
      void fetchCategories();
    }
  }, [isPublishModalOpen, fetchCategories]);

  const handlePublishSubmit = async (data: PublishFormData) => {
    if (!resourceId) {
      setPublishError(new CustomError(t('domains.maps.publish.error'), 'INVALID_RESOURCE_ID'));
      return;
    }

    setIsPublishing(true);
    setPublishError(null);

    try {
      const baseEndpoint = `/${resourceType}/${resourceId}/publish`;
      const endpoint = exportConfig
        ? `${baseEndpoint}?exportData=${encodeURIComponent(JSON.stringify(exportConfig))}`
        : baseEndpoint;

      const payload = {
        ...data,
        price: data.price ? parseFloat(data.price) : undefined,
      };

      const response = await apiService.request<PublishResponse>(endpoint, 'POST', {
        body: JSON.stringify(payload),
        headers: {
          'Content-Type': 'application/json',
        },
      });

      setIsPublishModalOpen(false);
      onSuccess?.(response?.message);
    } catch (error) {
      const baseMessage = t('common.publish.error');
      const enrichedMessage = buildErrorMessage(error, baseMessage, t);
      setPublishError(new CustomError(enrichedMessage, 'PUBLISH_ERROR'));
    } finally {
      setIsPublishing(false);
    }
  };

  return {
    isPublishing,
    publishError,
    isPublishModalOpen,
    categories,
    loadingCategories,
    handlePublishSubmit,
    openPublishModal: () => setIsPublishModalOpen(true),
    closePublishModal: () => {
      setIsPublishModalOpen(false);
      setPublishError(null);
    },
    clearError: () => setPublishError(null),
  };
}
