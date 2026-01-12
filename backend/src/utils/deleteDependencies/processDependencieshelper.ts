// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import {
  DeleteActions,
  IDataLayer,
  IDatasource,
  IDataSourceDependenciesResponse,
  IMap,
  IProcessedDataLayer,
  IProcessedDataSource,
  MapDatalayerWithActions,
  MapWithActions,
} from '../../types/deleteDependencies.types';

export function processDataSourceDependencies(
  data: IDatasource
): IDataSourceDependenciesResponse {
  const DataLayers: IProcessedDataLayer[] = [];

  data.DataLayers?.forEach((dataLayer) => {
    const processedDataLayer = processDataLayerDependencies(dataLayer);
    DataLayers.push(processedDataLayer);
  });

  const result: IProcessedDataSource = {
    id: data.id,
    name: data.name,
    created_at: data.created_at,
    updated_at: data.updated_at,
    actions: DeleteActions.REMOVE,
    DataLayers,
  };

  // console.log('processDataSourceDependencies result:');
  // console.log(JSON.stringify(result, null, 2));
  return { DataSource: result };
}

export function processDataLayerDependencies(
  dataLayer: IDataLayer
): IProcessedDataLayer {
  const Maps: MapWithActions[] = [];

  console.log('datalayer:', dataLayer);

  dataLayer?.Maps?.forEach((map) => {
    const { processedMaps: mapResults } = processMapDependencies(
      dataLayer.id,
      dataLayer.Plots ?? [],
      map
    );
    Maps.push(...mapResults);
  });

  const result: IProcessedDataLayer = {
    id: dataLayer.id,
    name: dataLayer.name,
    datasource_id: dataLayer.datasource_id,
    type: dataLayer.type,
    created_at: dataLayer.created_at,
    updated_at: dataLayer.updated_at,
    actions: DeleteActions.REMOVE,
    Maps,
  };

  if (dataLayer.Plots && dataLayer.Plots.length > 0) {
    result.Plots = dataLayer.Plots.map((plot) => ({
      ...plot,
      actions: DeleteActions.REMOVE,
    }));
  }

  return result;
}

export function processMapDependencies(
  dataLayerId: string,
  dataLayerPlots: any[],
  map: IMap
): {
  processedMaps: MapWithActions[];
} {
  const processedMaps: MapWithActions[] = [];

  console.log('style url:', map.style_url, 'dataLayerId:', dataLayerId);

  if (map.style_url === dataLayerId) {
    const processedMap = processRemoveMapDependencies(map);
    processedMaps.push(processedMap);
  } else {
    const processedMap = processDisassociateMapDependencies(
      dataLayerPlots,
      dataLayerId,
      map
    );
    processedMaps.push(processedMap);
  }

  return { processedMaps };
}

export function determineMapActions(dataLayerWithFullAsociations: IDataLayer): {
  processedMaps: MapWithActions[];
} {
  const processedMaps: MapWithActions[] = [];

  dataLayerWithFullAsociations?.Maps?.forEach((map) => {
    if (map.style_url === dataLayerWithFullAsociations.id) {
      const processedMap = processRemoveMapDependencies(map);
      processedMaps.push(processedMap);
    } else {
      const processedMap = processDisassociateMapDependencies(
        dataLayerWithFullAsociations.Plots ?? [],
        dataLayerWithFullAsociations.id,
        map
      );
      processedMaps.push(processedMap);
    }
  });

  return { processedMaps };
}

function processRemoveMapDependencies(map: IMap): MapWithActions {
  const mapWithActions: MapWithActions = {
    id: map.id,
    name: map.name,
    style_url: map.style_url,
    created_at: map.created_at,
    updated_at: map.updated_at,
    actions: DeleteActions.REMOVE,
    // Municipalities: map.Municipalities,
    MapDatalayers: map.MapDatalayers,
  };

  if (map.Reports && map.Reports.length > 0) {
    mapWithActions.Reports = map.Reports.map((report) => ({
      id: report.id,
      name: report.name,
      layers: report.layers,
      plots: report.plots,
      actions: DeleteActions.REMOVE,
    }));
  }

  if (map.Plots && map.Plots.length > 0) {
    mapWithActions.Plots = map.Plots.map((plot) => ({
      ...plot,
      actions: DeleteActions.REMOVE,
    }));
  }

  return mapWithActions;
}

function processDisassociateMapDependencies(
  dataLayerPlots: any[],
  dataLayerId: string,
  map: IMap
): MapWithActions {
  const dataLayerPlotIds = dataLayerPlots?.map((plot) => plot.id) ?? [];

  const mapWithActions: MapWithActions = {
    id: map.id,
    name: map.name,
    style_url: map.style_url,
    created_at: map.created_at,
    updated_at: map.updated_at,
    actions: DeleteActions.DISASSOCIATE,
    // Municipalities: map.Municipalities,
  };

  if (map.Plots && map.Plots.length > 0) {
    mapWithActions.Plots = map.Plots.filter((mapPlot: any) => {
      return dataLayerPlotIds.includes(mapPlot.id);
    }).map((mapPlot: any) => ({
      ...mapPlot,
      actions: DeleteActions.DISASSOCIATE,
    }));
  }

  if (map.MapDatalayers && map.MapDatalayers.length > 0) {
    mapWithActions.MapDatalayers = map.MapDatalayers.filter(
      (mapDatalayer) => mapDatalayer.datalayer_id === dataLayerId
    ).map(
      (mapDatalayer): MapDatalayerWithActions => ({
        key: mapDatalayer.key,
        datalayer_id: mapDatalayer.datalayer_id,
        configuration: mapDatalayer.configuration,
        actions: DeleteActions.DISASSOCIATE,
      })
    );
  }

  if (map.Reports && map.Reports.length > 0) {
    mapWithActions.Reports = map.Reports.filter((report) => {
      return report.layers?.some((layer: string) => {
        const parts = layer.split('-');
        const layerBaseId = parts.slice(0, -1).join('-');
        return layerBaseId === dataLayerId;
      });
    }).map((report) => ({
      id: report.id,
      name: report.name,
      layers: report.layers,
      plots: report.plots,
      actions: DeleteActions.DISASSOCIATE,
    }));
  }

  return mapWithActions;
}
