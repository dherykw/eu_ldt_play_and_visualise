// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { useContext, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ApiServiceContext } from '../context/ApiServiceContext';
import { MapsModel } from '../models/maps.model';
import { LayerItem } from '../models/reports.model';
import useList from './useList';
import { extractMapLayers, extractMapPlots } from '../pages/Report/utils/reportsUtils';
import { IApiService } from '../services/api/IApiService';

interface UseAvailableMapItemsResult {
  allMapsLoading: boolean;
  mapImage: string | null;
  availableLayers: LayerItem[];
  availablePlots: LayerItem[];
}

function useAvailableMapItems(mapIdProp?: string): UseAvailableMapItemsResult {
  const apiService: IApiService = useContext(ApiServiceContext)!;
  const { mapId: mapIdFromUrl } = useParams<{ mapId: string }>();
  const mapId = mapIdProp ?? mapIdFromUrl;

  const [mapImage, setMapImage] = useState<string | null>(null);
  const [availableLayers, setAvailableLayers] = useState<LayerItem[]>([]);
  const [availablePlots, setAvailablePlots] = useState<LayerItem[]>([]);

  const {
    data: allMapsData,
    loading: allMapsLoading,
    setTrigger: setMapsTrigger,
  } = useList<MapsModel>(apiService, 'maps');

  useEffect(() => {
    setMapsTrigger(Date.now());
  }, [setMapsTrigger]);

  useEffect(() => {
    if (allMapsLoading) return;

    if (allMapsData && mapId) {
      const currentMap = allMapsData.find((map) => map.id === mapId);
      if (currentMap) {
        if (currentMap.map_image) {
          setMapImage(currentMap.map_image);
        } else {
          setMapImage(null);
        }
        setAvailableLayers(extractMapLayers(currentMap));
        setAvailablePlots(extractMapPlots(currentMap));
      } else {
        setMapImage(null);
        setAvailableLayers([]);
        setAvailablePlots([]);
      }
    } else if (!allMapsLoading) {
      setMapImage(null);
      setAvailableLayers([]);
      setAvailablePlots([]);
    }
  }, [allMapsData, allMapsLoading, mapId]);

  return {
    allMapsLoading,
    mapImage,
    availableLayers,
    availablePlots,
  };
}

export default useAvailableMapItems;
