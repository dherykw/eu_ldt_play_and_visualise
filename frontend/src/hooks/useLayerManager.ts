import { useState, useEffect, useMemo } from 'react';
import { IApiService, CustomError } from '../services/api/IApiService';
import { LayerIdentifier } from '../models/map.model';

export interface DetailedLayerConfig {
  id: string;
  dataSource: {
    id: string;
    url: string;
  };
  configuration: {
    sourceType: string;
    type: string;
    [key: string]: unknown;
  };
}

export interface SourceConfig {
  id: string;
  type: string;
  url: string;
  [key: string]: unknown;
}

export interface LayerConfig {
  id: string;
  source: string;
  type: string;
  [key: string]: unknown;
}

export interface LayerError {
  layerId: string;
  message: string;
}

export interface UseLayerManagerReturn {
  sources: SourceConfig[];
  layers: LayerConfig[];
  errors: LayerError[];
  isLoading: boolean;
}

export type FetchStatus = 'loading' | 'success' | 'error';

export interface LayerStateData {
  status: FetchStatus;
  config: DetailedLayerConfig | null;
  error: Error | null;
}

export type InternalLayerState = Map<string, LayerStateData>;

export const identifyLayersToFetch = (
  layerStubs: LayerIdentifier[],
  fetchedData: InternalLayerState,
): LayerIdentifier[] => {
  const seenIds = new Set<string>();
  return layerStubs.filter((stub) => {
    if (!stub || !stub.id) {
      return false;
    }
    const isAlreadyPresent = fetchedData.has(stub.id);
    const isAlreadySeen = seenIds.has(stub.id);
    if (isAlreadyPresent || isAlreadySeen) {
      return false;
    }
    seenIds.add(stub.id);
    return true;
  });
};

const LAYER_RESOURCE_NAME = 'dataLayers';

export function useLayerManager(
  apiService: IApiService,
  layerStubs: LayerIdentifier[],
): UseLayerManagerReturn {
  const [internalState, setInternalState] = useState<InternalLayerState>(new Map());

  useEffect(() => {
    const layersToFetch = identifyLayersToFetch(layerStubs, internalState);

    if (layersToFetch.length === 0) {
      return;
    }

    const fetchLayer = async (id: string) => {
      setInternalState((prev) => {
        const newState = new Map(prev);
        newState.set(id, {
          status: 'loading',
          config: null,
          error: null,
        });
        return newState;
      });

      try {
        const config = await apiService.request<DetailedLayerConfig>(
          `${LAYER_RESOURCE_NAME}/${id}/data`,
          'GET',
        );
        setInternalState((prev) => {
          const newState = new Map(prev);
          newState.set(id, {
            status: 'success',
            config,
            error: null,
          });
          return newState;
        });
      } catch (err) {
        let errorMessage: CustomError;
        if (err instanceof Error) {
          errorMessage = new CustomError(
            err.message,
            (err as { code?: string }).code || 'FETCH_ERROR',
          );
        } else {
          errorMessage = new CustomError('An unknown error occurred', 'UNKNOWN_ERROR');
        }
        setInternalState((prev) => {
          const newState = new Map(prev);
          newState.set(id, {
            status: 'error',
            config: null,
            error: errorMessage,
          });
          return newState;
        });
      }
    };

    layersToFetch.forEach((stub) => {
      fetchLayer(stub.id);
    });
  }, [layerStubs, internalState, apiService]);

  return useMemo(() => {
    const sources = new Map<string, SourceConfig>();
    const layers: LayerConfig[] = [];
    const errors: LayerError[] = [];
    let isLoading = false;

    internalState.forEach((result, id) => {
      switch (result.status) {
        case 'success':
          if (result.config) {
            const { id: layerId, dataSource, configuration } = result.config;
            if (dataSource && !sources.has(dataSource.id)) {
              const sourceObject: SourceConfig = {
                id: dataSource.id,
                type: configuration.sourceType,
                url: dataSource.url,
              };
              sources.set(dataSource.id, sourceObject);
            }
            if (dataSource) {
              const layerObject: LayerConfig = {
                id: layerId,
                source: dataSource.id,
                ...configuration,
              };
              layers.push(layerObject);
            }
          }
          break;
        case 'error':
          if (result.error) {
            errors.push({
              layerId: id,
              message: result.error.message,
            });
          }
          break;
        default:
          // case 'loading':
          isLoading = true;
          break;
      }
    });

    return {
      sources: Array.from(sources.values()),
      layers,
      errors,
      isLoading,
    };
  }, [internalState]);
}
