// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import useList from './useList';
import { useApiService } from '../context/ApiServiceContext';
import { MapsModel } from '../models/maps.model';

interface UseMapNameResolverResult {
  mapName: string;
  isLoading: boolean;
}

export const useMapNameResolver = (mapId: string | undefined): UseMapNameResolverResult => {
  const { t } = useTranslation();
  const apiService = useApiService();
  const [mapName, setMapName] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const {
    data: mapsData,
    error: mapsError,
    loading: mapsLoading,
    setTrigger: setMapsTrigger,
  } = useList<MapsModel>(apiService, 'maps');

  useEffect(() => {
    setMapsTrigger(Date.now());
  }, [setMapsTrigger]);

  useEffect(() => {
    if (mapsLoading) return;

    if ((mapsError ?? !mapId) || !mapsData || mapsData.length === 0) {
      setMapName(t('common.unknown_map'));
      setIsLoading(false);
      return;
    }

    const currentMap = mapsData.find((map) => map.id === mapId);
    setMapName(currentMap ? currentMap.name : t('common.unknown_map'));
    setIsLoading(false);
  }, [mapsData, mapId, mapsError, mapsLoading, t]);

  return { mapName, isLoading };
};
