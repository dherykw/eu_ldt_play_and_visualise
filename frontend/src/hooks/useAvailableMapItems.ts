// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { useContext, useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { ApiServiceContext } from '../context/ApiServiceContext';
import { MapsModel } from '../models/maps.model';
import { LayerItem } from '../models/reports.model';
import { extractMapLayers, extractMapPlots } from '../pages/Report/utils/reportsUtils';

interface UseAvailableMapItemsResult {
  allMapsLoading: boolean;
  mapImage: string | null;
  availableLayers: LayerItem[];
  availablePlots: LayerItem[];
}

function useAvailableMapItems(mapIdProp?: string | null): UseAvailableMapItemsResult {
  const apiService = useContext(ApiServiceContext)!;
  const { mapId: mapIdFromUrl } = useParams<{ mapId: string }>();
  const mapId = mapIdProp === null ? null : (mapIdProp ?? mapIdFromUrl);

  const [mapImage, setMapImage] = useState<string | null>(null);
  const [availableLayers, setAvailableLayers] = useState<LayerItem[]>([]);
  const [availablePlots, setAvailablePlots] = useState<LayerItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchMap = useCallback(
    async (id: string) => {
      setLoading(true);
      try {
        const currentMap = await apiService.request<MapsModel>(`maps/${id}`, 'GET');
        if (currentMap) {
          setMapImage(currentMap.map_image ?? null);
          setAvailableLayers(extractMapLayers(currentMap));
          setAvailablePlots(extractMapPlots(currentMap));
        } else {
          setMapImage(null);
          setAvailableLayers([]);
          setAvailablePlots([]);
        }
      } catch {
        setMapImage(null);
        setAvailableLayers([]);
        setAvailablePlots([]);
      } finally {
        setLoading(false);
      }
    },
    [apiService],
  );

  useEffect(() => {
    if (!mapId || mapId === null) {
      setMapImage(null);
      setAvailableLayers([]);
      setAvailablePlots([]);
      setLoading(false);
      return;
    }

    void fetchMap(mapId);
  }, [mapId, fetchMap]);

  return {
    allMapsLoading: loading,
    mapImage,
    availableLayers,
    availablePlots,
  };
}

export default useAvailableMapItems;
