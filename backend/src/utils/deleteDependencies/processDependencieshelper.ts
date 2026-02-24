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
  IMapDependenciesResponse,
  IMapLayerDependenciesResponse,
  IMapPlotDependenciesResponse,
  IMunicipality,
  IMunicipalityDependenciesResponse,
  IPlot,
  IPlotDependenciesResponse,
  IProcessedDataLayer,
  IProcessedDataSource,
  IProcessedMap,
  IProcessedMunicipality,
  IProcessedPlot,
  MapDatalayerWithActions,
  MapLayer,
  MapPlot,
  MapWithActions,
  MapWithLayerDependencies,
  MapWithPlotDependencies,
} from '../../types/deleteDependencies.types.js';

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

  return { DataSource: result };
}

export function processDataLayerDependencies(
  dataLayer: IDataLayer
): IProcessedDataLayer {
  const Maps: MapWithActions[] = [];

  dataLayer?.Maps?.forEach((map) => {
    const { processedMaps: mapResults } =
      processMapDependenciesInDataLayerContext(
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

export function processMapDependenciesInDataLayerContext(
  dataLayerId: string,
  dataLayerPlots: any[],
  map: IMap
): {
  processedMaps: MapWithActions[];
} {
  const processedMaps: MapWithActions[] = [];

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
    MapDatalayers: map.MapDatalayers,
  };

  if (map.Reports && map.Reports.length > 0) {
    mapWithActions.Reports = map.Reports.map((report) => ({
      id: report.id,
      name: report.name,
      layers: report.layers,
      plots: report.plots,
      created_at: report.created_at,
      updated_at: report.updated_at,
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
        id: mapDatalayer.id,
        datalayer_id: mapDatalayer.datalayer_id,
        configuration: mapDatalayer.configuration,
        actions: DeleteActions.DISASSOCIATE,
      })
    );
  }

  if (map.Reports && map.Reports.length > 0) {
    mapWithActions.Reports = map.Reports.filter((report) => {
      return report.layers?.some((layerId: string) => {
        return map.MapDatalayers?.some(
          (mapDatalayer) =>
            mapDatalayer.id === layerId &&
            mapDatalayer.datalayer_id === dataLayerId
        );
      });
    }).map((report) => ({
      id: report.id,
      name: report.name,
      layers: report.layers,
      plots: report.plots,
      created_at: report.created_at,
      updated_at: report.updated_at,
      actions: DeleteActions.DISASSOCIATE,
    }));
  }

  return mapWithActions;
}

export function processMapDependencies(map: IMap): IMapDependenciesResponse {
  const hasReports = (map.Reports?.length ?? 0) > 0;
  const hasPlots = (map.Plots?.length ?? 0) > 0;
  const hasMunicipalities = (map.Municipalities?.length ?? 0) > 0;

  let mapAction = DeleteActions.REMOVE;
  if (hasReports) {
    mapAction = DeleteActions.REMOVE;
  } else if (hasPlots || hasMunicipalities) {
    mapAction = DeleteActions.DISASSOCIATE;
  }

  const processedMap: IProcessedMap = {
    id: map.id,
    name: map.name,
    style_url: map.style_url,
    created_at: map.created_at,
    updated_at: map.updated_at,
    actions: mapAction,
  };

  if (map.Reports && map.Reports.length > 0) {
    processedMap.Reports = map.Reports.map((report) => ({
      id: report.id,
      name: report.name,
      layers: report.layers,
      plots: report.plots,
      created_at: report.created_at,
      updated_at: report.updated_at,
      actions: DeleteActions.REMOVE,
    }));
  }

  if (map.Plots && map.Plots.length > 0) {
    processedMap.Plots = map.Plots.map((plot) => ({
      id: plot.id,
      name: plot.name,
      plot_type: plot.plot_type,
      created_at: plot.created_at,
      updated_at: plot.updated_at,
      actions: DeleteActions.DISASSOCIATE,
    }));
  }

  if (map.Municipalities && map.Municipalities.length > 0) {
    processedMap.Municipalities = map.Municipalities.map((municipality) => ({
      ...municipality,
      actions: DeleteActions.DISASSOCIATE,
    }));
  }

  if (map.MapDatalayers && map.MapDatalayers.length > 0) {
    const seenIds = new Set();

    processedMap.DataLayers = map.MapDatalayers.map((mapDatalayer: any) => ({
      ...mapDatalayer.DataLayer,
      actions: DeleteActions.DISASSOCIATE,
    })).filter((dataLayer) => {
      if (!dataLayer.id || seenIds.has(dataLayer.id)) {
        return false;
      }
      seenIds.add(dataLayer.id);
      return true;
    });
  }

  return { Map: processedMap };
}

export function processMunicipalityDependencies(
  municipality: IMunicipality
): IMunicipalityDependenciesResponse {
  const Maps = municipality.Maps ?? [];

  const processedMunicipality: IProcessedMunicipality = {
    id: municipality.id,
    name: municipality.name,
    created_at: municipality.created_at,
    updated_at: municipality.updated_at,
    actions: DeleteActions.REMOVE,
  };

  if (Maps && Maps.length > 0) {
    processedMunicipality.Maps = Maps.map((map) => ({
      id: map.id,
      name: map.name,
      style_url: map.style_url,
      created_at: map.created_at,
      updated_at: map.updated_at,
      actions: DeleteActions.DISASSOCIATE,
    }));
  }

  return { Municipality: processedMunicipality };
}

export function processPlotDependencies(
  plot: IPlot
): IPlotDependenciesResponse {
  const Maps = plot.Maps ?? [];
  const dataLayer = (plot as any).dataLayer;

  const processedPlot: IProcessedPlot = {
    id: plot.id,
    name: plot.name,
    plot_type: plot.plot_type,
    created_at: plot.created_at,
    updated_at: plot.updated_at,
    actions: DeleteActions.REMOVE,
  };

  if (dataLayer) {
    processedPlot.DataLayer = {
      id: dataLayer.id,
      name: dataLayer.name,
      datasource_id: dataLayer.datasource_id,
      type: dataLayer.type,
      created_at: dataLayer.created_at,
      updated_at: dataLayer.updated_at,
      actions: DeleteActions.DISASSOCIATE,
    };
  }

  if (Maps && Maps.length > 0) {
    processedPlot.Maps = Maps.map((map: IMap): MapWithActions => {
      const processedMap: MapWithActions = {
        id: map.id,
        name: map.name,
        style_url: map.style_url,
        created_at: map.created_at,
        updated_at: map.updated_at,
        actions: DeleteActions.DISASSOCIATE,
      };

      if (map.Reports && map.Reports.length > 0) {
        processedMap.Reports = map.Reports.map((report) => ({
          id: report.id,
          name: report.name,
          layers: report.layers,
          plots: report.plots,
          created_at: report.created_at,
          updated_at: report.updated_at,
          actions: DeleteActions.DISASSOCIATE,
        }));
      }

      if (map.Municipalities && map.Municipalities.length > 0) {
        processedMap.Municipalities = map.Municipalities.map(
          (municipality) => ({
            ...municipality,
            actions: DeleteActions.DISASSOCIATE,
          })
        );
      }

      return processedMap;
    });
  }

  return { Plot: processedPlot };
}

export function processMapLayerDependencies(
  mapData: MapWithLayerDependencies
): IMapLayerDependenciesResponse | null {
  if (!mapData?.MapDatalayers || mapData.MapDatalayers.length === 0) {
    return null;
  }

  const mapDatalayer = mapData.MapDatalayers[0];

  const layerWithActions: MapLayer = {
    key: mapDatalayer.key,
    name: mapDatalayer.configuration.name,
    created_at: mapDatalayer.created_at,
    updated_at: mapDatalayer.updated_at,
    actions: DeleteActions.REMOVE,
    Map: {
      id: mapData.id,
      name: mapData.name,
      style_url: mapData.style_url,
      created_at: mapData.created_at,
      updated_at: mapData.updated_at,
      actions: DeleteActions.DISASSOCIATE,
      Reports: mapData.Reports?.map((report) => ({
        id: report.id,
        name: report.name,
        layers: report.layers,
        plots: report.plots,
        created_at: report.created_at,
        updated_at: report.updated_at,
        actions: DeleteActions.DISASSOCIATE,
      })),
    },
  };

  return { Layer: layerWithActions };
}

export function processMapPlotDependencies(
  mapData: MapWithPlotDependencies
): IMapPlotDependenciesResponse | null {
  if (!mapData?.Plots || mapData.Plots.length === 0) {
    return null;
  }

  const plot = mapData.Plots[0];

  const plotWithActions: MapPlot = {
    id: plot.id,
    name: plot.name,
    plot_type: plot.plot_type,
    data_layer_id: plot.data_layer_id,
    created_at: plot.created_at,
    updated_at: plot.updated_at,
    actions: DeleteActions.REMOVE,
    Map: {
      id: mapData.id,
      name: mapData.name,
      style_url: mapData.style_url,
      created_at: mapData.created_at,
      updated_at: mapData.updated_at,
      actions: DeleteActions.DISASSOCIATE,
      Reports: mapData.Reports?.map((report) => ({
        id: report.id,
        name: report.name,
        layers: report.layers,
        plots: report.plots,
        created_at: report.created_at,
        updated_at: report.updated_at,
        actions: DeleteActions.DISASSOCIATE,
      })),
    },
  };

  return { Plot: plotWithActions };
}
