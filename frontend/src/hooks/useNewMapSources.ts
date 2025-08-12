import { useEffect } from 'react';
import { IApiService, CustomError } from '../services/api/IApiService';
import { MapSource, MapError, LayerConfig } from '../components/Maps/maps.interfaces';
import fetchMissingSources from '../utils/fetchMissingSources';

interface UseNewMapSourcesProps {
  apiService: IApiService;
  layers: LayerConfig[];
  mapSources: MapSource[];
  allMapSources: MapSource[];
  isLoadingMapData: boolean;
  setAllMapSources: React.Dispatch<React.SetStateAction<MapSource[]>>;
  setNewSourceErrors: React.Dispatch<React.SetStateAction<MapError[]>>;
}

const useNewMapSources = ({
  apiService,
  layers,
  mapSources,
  allMapSources,
  isLoadingMapData,
  setAllMapSources,
  setNewSourceErrors,
}: UseNewMapSourcesProps) => {
  useEffect(() => {
    if (isLoadingMapData) {
      return;
    }

    const requiredSourceIds = new Set<string>();
    layers.forEach((layer) => {
      if (layer.id) {
        requiredSourceIds.add(layer.id);
      }
    });

    const existingSourceIds = new Set<string>();
    mapSources.forEach((source) => existingSourceIds.add(source.id));
    allMapSources.forEach((source) => existingSourceIds.add(source.id));

    const missingSourceIds = Array.from(requiredSourceIds).filter(
      (sourceId) => !existingSourceIds.has(sourceId),
    );

    if (missingSourceIds.length > 0) {
      setNewSourceErrors([]);

      const fetchSources = async () => {
        try {
          const { fetchedSources, errors } = await fetchMissingSources(
            apiService,
            missingSourceIds,
            existingSourceIds,
          );

          if (errors.length > 0) {
            setNewSourceErrors(errors);
          }

          if (fetchedSources.length > 0) {
            setAllMapSources((prevSources) => {
              const sourcesMap = new Map<string, MapSource>(
                prevSources.map((source) => [source.id, source]),
              );
              fetchedSources.forEach((source) => sourcesMap.set(source.id, source));
              return Array.from(sourcesMap.values());
            });
          }
        } catch (error: unknown) {
          setNewSourceErrors([
            {
              id: 'fetch-error',
              type: 'map',
              error:
                error instanceof Error
                  ? new CustomError(error.message, 'FETCH_ERROR')
                  : new CustomError('Unknown error during fetch', 'UNKNOWN_FETCH_ERROR'),
            },
          ]);
        }
      };

      fetchSources();
    }
  }, [
    layers,
    mapSources,
    isLoadingMapData,
    allMapSources,
    apiService,
    setAllMapSources,
    setNewSourceErrors,
  ]);
};

export default useNewMapSources;
