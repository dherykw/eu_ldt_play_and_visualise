interface IMap {
  id: string;
  name: string;
  style_url: string;
  Municipalities?: Array<{ id: string; name: string }>;
  Reports?: any[];
  Plots?: any[];
  map_datalayer?: any;
  MapDatalayers?: Array<{
    key: string;
    datalayer_id: string;
    configuration: any;
  }>;
}

interface IDatasource {
  id: string;
  name: string;
  Municipalities?: Array<{
    id: string;
    name: string;
  }>;
  DataLayers?: Array<{
    id: string;
    name: string;
    datasource_id: string;
    type: string;
    Maps?: Array<{
      id: string;
      name: string;
      style_url: string;
      MapDatalayers?: Array<{
        key: string;
        datalayer_id: string;
        configuration: any;
      }>;
      Reports?: Array<{
        id: string;
        name: string;
        layers: any;
        plots: any;
      }>;
      Plots?: Array<{
        id: string;
        name: string;
        plot_type: string;
      }>;
    }>;
    Plots?: Array<{
      id: string;
      name: string;
      plot_type: string;
    }>;
  }>;
}

interface IDataLayer {
  id: string;
  name: string;
  datasource_id: string;
  type: string;
  Maps?: IMap[];
  Plots?: any[];
}

export enum DeleteActions {
  REMOVE = 'remove',
  DISASSOCIATE = 'disassociate',
}

interface IProcessedDataLayer {
  id: string;
  name: string;
  datasource_id: string;
  type: string;
  actions: string;
  Maps: IMap[];
  Plots?: any[];
}

interface IMunicipalityBasic {
  id: string;
  name: string;
}

interface IProcessedDataSource {
  id: string;
  name: string;
  Municipalities?: IMunicipalityBasic[];
  actions: string;
  DataLayers: IProcessedDataLayer[];
}

interface IDataSourceDependenciesResponse {
  DataSource: IProcessedDataSource;
}

export { IDataSourceDependenciesResponse };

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
    actions: DeleteActions.REMOVE,
    Municipalities: data.Municipalities,
    DataLayers,
  };

  // console.log('processDataSourceDependencies result:');
  // console.log(JSON.stringify(result, null, 2));
  return { DataSource: result };
}

export function processDataLayerDependencies(
  dataLayer: IDataLayer
): IProcessedDataLayer {
  const Maps: IMap[] = [];

  console.log('datalayer:', dataLayer);

  dataLayer?.Maps?.forEach((map) => {
    const { processedMaps: mapResults } = processMapDependencies(
      dataLayer.id,
      dataLayer.Plots,
      map
    );
    Maps.push(...mapResults);
  });

  const result: IProcessedDataLayer = {
    id: dataLayer.id,
    name: dataLayer.name,
    datasource_id: dataLayer.datasource_id,
    type: dataLayer.type,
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
  processedMaps: IMap[];
} {
  const processedMaps: IMap[] = [];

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
  processedMaps: IMap[];
} {
  const processedMaps: IMap[] = [];

  dataLayerWithFullAsociations?.Maps?.forEach((map) => {
    if (map.style_url === dataLayerWithFullAsociations.id) {
      const processedMap = processRemoveMapDependencies(map);
      processedMaps.push(processedMap);
    } else {
      const processedMap = processDisassociateMapDependencies(
        dataLayerWithFullAsociations.Plots,
        dataLayerWithFullAsociations.id,
        map
      );
      processedMaps.push(processedMap);
    }
  });

  return { processedMaps };
}

function processRemoveMapDependencies(map: IMap): IMap {
  const mapWithActions: IMap = {
    id: map.id,
    name: map.name,
    style_url: map.style_url,
    actions: DeleteActions.REMOVE,
    Municipalities: map.Municipalities,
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
      id: plot.id,
      name: plot.name,
      plot_type: plot.plot_type,
      actions: DeleteActions.REMOVE,
    }));
  }

  return mapWithActions;
}

function processDisassociateMapDependencies(
  dataLayerPlots: any[],
  dataLayerId: string,
  map: IMap
): IMap {
  const dataLayerPlotIds = dataLayerPlots?.map((plot) => plot.id) ?? [];

  const mapWithActions: IMap = {
    id: map.id,
    name: map.name,
    style_url: map.style_url,
    actions: DeleteActions.DISASSOCIATE,
    Municipalities: map.Municipalities,
  };

  if (map.Plots && map.Plots.length > 0) {
    mapWithActions.Plots = map.Plots.filter((plot) =>
      dataLayerPlotIds.includes(plot.id)
    ).map((plot) => ({
      id: plot.id,
      name: plot.name,
      plot_type: plot.plot_type,
      actions: DeleteActions.DISASSOCIATE,
    }));
  }

  if (map.MapDatalayers && map.MapDatalayers.length > 0) {
    mapWithActions.MapDatalayers = map.MapDatalayers.filter(
      (mapDatalayer) => mapDatalayer.datalayer_id === dataLayerId
    ).map((mapDatalayer) => ({
      key: mapDatalayer.key,
      datalayer_id: mapDatalayer.datalayer_id,
      configuration: mapDatalayer.configuration,
      actions: DeleteActions.DISASSOCIATE,
    }));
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
