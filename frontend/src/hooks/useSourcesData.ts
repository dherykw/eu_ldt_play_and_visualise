import { useState, useEffect, useMemo } from 'react';
import * as GeoJSON from 'geojson';
import { IApiService, CustomError } from '../services/api';
import {
  MapDataResponse,
  MapSource,
  MapError,
  UseSourcesDataHookResult,
} from '../components/Maps/maps.interfaces';

const useSourcesData = (apiService: IApiService, map_id: string): UseSourcesDataHookResult => {
  const [mapSources, setMapSources] = useState<MapSource[]>([]);
  const [isLoadingMapData, setIsLoadingMapData] = useState<boolean>(true);
  const [mapErrors, setMapErrors] = useState<MapError[]>([]);
  useEffect(() => {
    if (!map_id) {
      setIsLoadingMapData(false);
      setMapSources([]);
      setMapErrors([]);
      return;
    }

    const fetchMapData = async () => {
      setIsLoadingMapData(true);
      setMapErrors([]);
      const fetchingPromises = new Map<string, Promise<unknown>>();

      const currentErrors: MapError[] = [];
      let fetchedMapData: MapSource[] = [];
      const unkE = new CustomError('Unknown error', 'UNKNOWN_ERROR');

      try {
        const mapDataResponse = await apiService.request<MapDataResponse>(`maps/${map_id}`, 'get');
        const layersToFetch = mapDataResponse.layers || [];

        const dataPromises = layersToFetch.map(async (layer) => {
          const layerId = layer.id;

          if (!fetchingPromises.has(layerId)) {
            const promise = (async () => {
              try {
                const data = await apiService.request<unknown>(`dataLayers/${layerId}/data`, 'get');
                return data;
              } catch (error: unknown) {
                const customError = error instanceof CustomError ? error : unkE;
                currentErrors.push({
                  id: layerId,
                  type: 'layer',
                  error: customError,
                });
                throw error;
              } finally {
                fetchingPromises.delete(layerId);
              }
            })();
            fetchingPromises.set(layerId, promise);
          }

          try {
            const responseData = await fetchingPromises.get(layerId);
            const { data } = responseData as { data: GeoJSON.GeoJSON };
            return { id: layerId, data };
          } catch (error) {
            return null;
          }
        });

        const results = await Promise.all(dataPromises);

        fetchedMapData = results
          .filter((result): result is { id: string; data: GeoJSON.GeoJSON } => result !== null)
          .map((result) => ({
            id: result.id,
            type: 'geojson',
            data: result.data as GeoJSON.GeoJSON,
          }));
      } catch (error: unknown) {
        const customError = error instanceof CustomError ? error : unkE;
        currentErrors.push({
          id: map_id,
          type: 'map',
          error: customError,
        });
      } finally {
        setMapSources(fetchedMapData);
        setMapErrors(currentErrors);
        setIsLoadingMapData(false);
      }
    };

    fetchMapData();
  }, [apiService, map_id]);

  return useMemo(
    () => ({ mapSources, isLoadingMapData, mapErrors }),
    [mapSources, isLoadingMapData, mapErrors],
  );
};

export default useSourcesData;
