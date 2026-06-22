// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import { useCallback, useState } from 'react';
import { MapLayer, MapPlot } from '../../../models/maps.model';
import { IApiService } from '../../../services/api/IApiService';
import { IMapLayerDependencies, IMapPlotDependencies } from '../../../types/dependencies.types';

interface DependencyCheckItem {
  type: 'layer' | 'plot';
  item: MapLayer | MapPlot;
  hasDependencies?: boolean;
  dependencies?: IMapLayerDependencies | IMapPlotDependencies | null;
}

interface UseDependencyCheckParams {
  mapId: string | undefined;
  apiService: IApiService;
  onConfirmDeleteLayer: (layer: MapLayer) => void;
  onConfirmDeletePlot: (plot: MapPlot) => void;
}

interface UseDependencyCheckReturn {
  itemToDelete: DependencyCheckItem | null;
  isCheckingDependencies: boolean;
  checkAndDeleteLayer: (layer: MapLayer) => Promise<void>;
  checkAndDeletePlot: (plot: MapPlot) => Promise<void>;
  confirmDelete: () => void;
  cancelDelete: () => void;
}

export function useDependencyCheck({
  mapId,
  apiService,
  onConfirmDeleteLayer,
  onConfirmDeletePlot,
}: UseDependencyCheckParams): UseDependencyCheckReturn {
  const [itemToDelete, setItemToDelete] = useState<DependencyCheckItem | null>(null);
  const [isCheckingDependencies, setIsCheckingDependencies] = useState(false);

  const checkAndDeleteLayer = useCallback(
    async (layer: MapLayer) => {
      if (!mapId) {
        setItemToDelete({ type: 'layer', item: layer, hasDependencies: false, dependencies: null });
        return;
      }

      setIsCheckingDependencies(true);
      try {
        const response = await apiService.request<{
          hasDependencies: boolean;
          dependencies: IMapLayerDependencies | null;
        }>(`maps/${mapId}/check-layer-dependencies/${layer.layerId}`, 'GET');

        setItemToDelete({
          type: 'layer',
          item: layer,
          hasDependencies: response.hasDependencies,
          dependencies: response.dependencies,
        });
      } catch {
        setItemToDelete({ type: 'layer', item: layer });
      } finally {
        setIsCheckingDependencies(false);
      }
    },
    [mapId, apiService],
  );

  const checkAndDeletePlot = useCallback(
    async (plot: MapPlot) => {
      if (!mapId) {
        setItemToDelete({ type: 'plot', item: plot, hasDependencies: false, dependencies: null });
        return;
      }

      setIsCheckingDependencies(true);
      try {
        const response = await apiService.request<{
          hasDependencies: boolean;
          dependencies: IMapPlotDependencies | null;
        }>(`maps/${mapId}/check-plot-dependencies/${plot.id}`, 'GET');

        setItemToDelete({
          type: 'plot',
          item: plot,
          hasDependencies: response.hasDependencies,
          dependencies: response.dependencies,
        });
      } catch {
        setItemToDelete({ type: 'plot', item: plot });
      } finally {
        setIsCheckingDependencies(false);
      }
    },
    [mapId, apiService],
  );

  const confirmDelete = useCallback(() => {
    if (!itemToDelete) return;

    if (itemToDelete.type === 'layer') {
      onConfirmDeleteLayer(itemToDelete.item as MapLayer);
    } else if (itemToDelete.type === 'plot') {
      onConfirmDeletePlot(itemToDelete.item as MapPlot);
    }

    setItemToDelete(null);
  }, [itemToDelete, onConfirmDeleteLayer, onConfirmDeletePlot]);

  const cancelDelete = useCallback(() => {
    setItemToDelete(null);
  }, []);

  return {
    itemToDelete,
    isCheckingDependencies,
    checkAndDeleteLayer,
    checkAndDeletePlot,
    confirmDelete,
    cancelDelete,
  };
}
