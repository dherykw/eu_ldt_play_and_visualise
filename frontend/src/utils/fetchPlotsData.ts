// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { PlotExecution } from '../components/PVBatchGeneral/BatchPlotContext';
import { PlotsModel } from '../models/plots.model';
import { DataItem, MapPlot } from '../pages/Plots/utils/shared';
import { IApiService } from '../services/api';
import fetchLayersData from './fetchLayersData';

export interface PlotData {
  plotInfo: PlotsModel;
  layerData: DataItem[] | null;
}

export async function fetchAllPlotsData(
  apiService: IApiService,
  plots: MapPlot[],
  plotExecutions: PlotExecution[] = [],
): Promise<Map<string, PlotData>> {
  if (!apiService || plots.length === 0) {
    return new Map();
  }

  try {
    const layerFetchKeys = new Map<
      string,
      { dataLayerId: string; executionId: string | undefined }
    >();
    for (const plot of plots) {
      const executionId = plotExecutions.find((pe) => pe.plotId === plot.id)?.executionId;
      const key = `${plot.configuration.dataLayerId}:${executionId ?? ''}`;
      if (!layerFetchKeys.has(key)) {
        layerFetchKeys.set(key, { dataLayerId: plot.configuration.dataLayerId, executionId });
      }
    }

    const dataLayerPromises = Array.from(layerFetchKeys.entries()).map(
      async ([key, { dataLayerId, executionId }]) => ({
        key,
        data: await fetchLayersData(apiService, dataLayerId, executionId),
      }),
    );

    const plotPromises = plots.map(async (plot) => ({
      plotId: plot.id,
      plotInfo: await apiService.request<PlotsModel>(
        `dataLayers/${plot.configuration.dataLayerId}/plots/${plot.id}`,
        'GET',
      ),
    }));

    const [dataLayerResults, plotResults] = await Promise.all([
      Promise.all(dataLayerPromises),
      Promise.all(plotPromises),
    ]);

    const dataLayerMap = new Map(dataLayerResults.map((result) => [result.key, result.data.data]));

    const combinedData = new Map<string, PlotData>();
    // eslint-disable-next-line no-restricted-syntax
    for (const plot of plots) {
      const executionId = plotExecutions.find((pe) => pe.plotId === plot.id)?.executionId;
      const key = `${plot.configuration.dataLayerId}:${executionId ?? ''}`;
      const plotInfo = plotResults.find((r) => r.plotId === plot.id)?.plotInfo;
      const layerData = dataLayerMap.get(key) ?? null;

      if (plotInfo) {
        combinedData.set(plot.id, {
          plotInfo,
          layerData,
        });
      }
    }

    return combinedData;
  } catch (error) {
    throw new Error(
      `Error fetching plots data: ${error instanceof Error ? error.message : 'Unknown error'}`,
    );
  }
}
