// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { useEffect, useState } from 'react';
import { DataLayerModel } from '../models/dataLayers.model';
import { MapLayer, MapPlot } from '../models/maps.model';
import { MunicipalitiesModel } from '../models/municipalities.model';
import { PlotsModel } from '../models/plots.model';
import { IApiService } from '../services/api';
import { LayerMapSummary, PlotMapSummary } from '../utils/mapSummary';

export function useMapSummaryData(
  open: boolean,
  api: IApiService,
  municipalities: MunicipalitiesModel[],
  layers: MapLayer[],
  plots: MapPlot[],
  isUserLoggedInAndHasRole: boolean,
  mapStyleId?: string,
) {
  const [dataLayersData, setDataLayersData] = useState<DataLayerModel[]>([]);
  const [layersData, setLayersData] = useState<LayerMapSummary[]>([]);
  const [plotsData, setPlotsData] = useState<PlotMapSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!open) return;

    const fetchData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const layerIds = layers.map((l) => l.id);
        const plotIds = plots.map((p) => p.configuration?.dataLayerId).filter(Boolean);

        const allIds = [...layerIds, ...plotIds];
        if (mapStyleId) allIds.push(mapStyleId);

        const uniqueIds = [...new Set(allIds)];

        let dataLayersInfo: DataLayerModel[] = [];
        if (isUserLoggedInAndHasRole) {
          dataLayersInfo = await Promise.all(
            uniqueIds.map((id) => api.request<DataLayerModel>(`dataLayers/${id}`, 'GET')),
          );
          setDataLayersData(dataLayersInfo);
        }

        const dataLayerNameMap = new Map(dataLayersInfo.map((dl) => [dl.id, dl.name]));

        setLayersData(
          layers.map((l) => ({
            ...l,
            dataLayerName: dataLayerNameMap.get(l.id) ?? 'Unknown DataLayer',
          })),
        );

        const plotDetails = await Promise.all(
          plots.map(async (plot) => {
            const id = plot.configuration?.dataLayerId;
            const full = await api.request<PlotsModel>(`dataLayers/${id}/plots/${plot.id}`, 'GET');
            return {
              ...full,
              dataLayerName: dataLayerNameMap.get(id) ?? 'Unknown DataLayer',
            };
          }),
        );

        setPlotsData(plotDetails);
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error'));
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [open, api, municipalities, layers, plots, mapStyleId]);

  return {
    isLoading,
    error,
    dataLayersData,
    layersData,
    plotsData,
  };
}
