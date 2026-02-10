import {
  DeleteActions,
  IDataLayer,
  IMap,
  MapWithActions,
} from '../../types/deleteDependencies.types.js';

export async function processDeleteDataSourceDependencies(
  dataLayer: IDataLayer,
  userId: string,
  t: any
): Promise<void> {
  await processDataLayerMaps(dataLayer, userId, t);
  await deleteDataLayerPlots(dataLayer, userId, t);
  const { deleteDataLayerService } = await import('../dataLayer.service.js');
  await deleteDataLayerService(dataLayer.id, userId, t);
}

export async function processDeleteDataLayerDependencies(
  dataLayer: IDataLayer,
  userId: string,
  t: any
): Promise<void> {
  await processDataLayerMaps(dataLayer, userId, t);
  await deleteDataLayerPlots(dataLayer, userId, t);
}

export async function processDeleteMapDependencies(
  map: MapWithActions,
  userId: string,
  t: any
): Promise<void> {
  const {
    dissasociateMapDataLayerService,
    dissasociateMapPlotService,
    dissasociateMapMunicipalityService,
  } = await import('../map.service.js');
  await dissasociateMapDataLayerService(map.id, t);
  await dissasociateMapPlotService(map.id, t);
  await deleteAllMapReports(map, userId, t);
  await dissasociateMapMunicipalityService(map.id, t);
}

export async function processDataLayerMaps(
  dataLayer: IDataLayer,
  userId: string,
  t: any
): Promise<void> {
  for (const map of dataLayer.Maps ?? []) {
    if (map.actions === DeleteActions.DISASSOCIATE) {
      await handleMapDisassociation(map, userId, t);
    } else if (map.actions === DeleteActions.REMOVE) {
      await handleMapRemoval(map, userId, t);
    }
  }
}

async function handleMapDisassociation(
  map: MapWithActions,
  userId: string,
  t: any
): Promise<void> {
  await disassociateMapDataLayers(map, t);
  await disassociateMapPlots(map, t);
  await updateReportsAfterDisassociation(map, userId, t);
}

async function handleMapRemoval(
  map: MapWithActions,
  userId: string,
  t: any
): Promise<void> {
  const {
    dissasociateMapDataLayerService,
    dissasociateMapPlotService,
    deleteMapService,
  } = await import('../map.service.js');
  await dissasociateMapDataLayerService(map.id, t);
  await dissasociateMapPlotService(map.id, t);
  await deleteAllMapReports(map, userId, t);
  await deleteMapService(map.id, userId, t);
}

async function disassociateMapDataLayers(
  map: MapWithActions,
  t: any
): Promise<void> {
  const { dissasociateMapDataLayerService } = await import('../map.service.js');
  for (const mapDatalayer of map.MapDatalayers ?? []) {
    if (mapDatalayer.actions === DeleteActions.DISASSOCIATE) {
      await dissasociateMapDataLayerService(
        map.id,
        t,
        mapDatalayer.datalayer_id
      );
    }
  }
}

async function disassociateMapPlots(
  map: MapWithActions,
  t: any
): Promise<void> {
  const { dissasociateMapPlotService } = await import('../map.service.js');
  for (const mapPlot of map.Plots ?? []) {
    if (mapPlot.actions === DeleteActions.DISASSOCIATE) {
      await dissasociateMapPlotService(map.id, t, mapPlot.id);
    }
  }
}

async function updateReportsAfterDisassociation(
  map: MapWithActions,
  userId: string,
  t: any
): Promise<void> {
  const { getReportByIdService, updateReportService } = await import(
    '../report.service.js'
  );
  const disassociatedLayerKeys = new Set(
    (map.MapDatalayers ?? [])
      .filter((mdl) => mdl.actions === DeleteActions.DISASSOCIATE)
      .map((mdl) => mdl.id)
  );

  const disassociatedPlotIds = new Set(
    (map.Plots ?? [])
      .filter((plot) => plot.actions === DeleteActions.DISASSOCIATE)
      .map((plot) => plot.id)
  );

  for (const report of map.Reports ?? []) {
    const updatedLayers = (report.layers ?? []).filter(
      (layerKey) => !disassociatedLayerKeys.has(layerKey)
    );

    const updatedPlots = (report.plots ?? []).filter(
      (plotId) => !disassociatedPlotIds.has(plotId)
    );

    const hasChanges =
      updatedLayers.length !== (report.layers ?? []).length ||
      updatedPlots.length !== (report.plots ?? []).length;

    if (hasChanges) {
      const actualReport = await getReportByIdService(
        map.id,
        report.id,
        userId
      );

      await updateReportService(
        map.id,
        report.id,
        {
          ...actualReport,
          layers: updatedLayers,
          plots: updatedPlots,
        },
        userId,
        t,
        updatedLayers.length === 0
      );
    }
  }
}

async function deleteAllMapReports(
  map: MapWithActions,
  userId: string,
  t: any
): Promise<void> {
  const { deleteReportService } = await import('../report.service.js');
  for (const report of map.Reports ?? []) {
    await deleteReportService(map.id, report.id, userId, t);
  }
}

async function deleteDataLayerPlots(
  dataLayer: IDataLayer,
  userId: string,
  t: any
): Promise<void> {
  const { deletePlotService } = await import('../plot.service.js');
  for (const plot of dataLayer.Plots ?? []) {
    await deletePlotService(dataLayer.id, plot.id, userId, t);
  }
}

export async function processDeleteMunicipalityDependencies(
  map: IMap,
  t: any
): Promise<void> {
  const { dissasociateMapMunicipalityService } = await import(
    '../map.service.js'
  );
  await dissasociateMapMunicipalityService(map.id, t);
}
