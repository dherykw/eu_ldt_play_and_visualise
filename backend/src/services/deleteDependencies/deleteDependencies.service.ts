import {
  DeleteActions,
  IDataLayer,
  MapWithActions,
} from '../../types/deleteDependencies.types.js';
import { deleteDataLayerService } from '../dataLayer.service.js';
import {
  deleteMapService,
  dissasociateMapDataLayerService,
  dissasociateMapPlotService,
} from '../map.service.js';
import { deletePlotService } from '../plot.service.js';
import {
  deleteReportService,
  getReportByIdService,
  updateReportService,
} from '../report.service.js';

export async function processDeleteDataLayerDependencies(
  dataLayer: IDataLayer,
  userId: string,
  t: any
): Promise<void> {
  await processDataLayerMaps(dataLayer, userId, t);
  await deleteDataLayerPlots(dataLayer, userId, t);
  await deleteDataLayerService(dataLayer.id, userId, t);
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
  await disassociateMapDataLayers(map);
  await disassociateMapPlots(map);
  await updateReportsAfterDisassociation(map, userId);
}

async function handleMapRemoval(
  map: MapWithActions,
  userId: string,
  t: any
): Promise<void> {
  await dissasociateMapDataLayerService(map.id, t);
  await dissasociateMapPlotService(map.id, t);
  await deleteAllMapReports(map, userId, t);
  await deleteMapService(map.id, userId, t);
}

async function disassociateMapDataLayers(map: MapWithActions): Promise<void> {
  for (const mapDatalayer of map.MapDatalayers ?? []) {
    if (mapDatalayer.actions === DeleteActions.DISASSOCIATE) {
      await dissasociateMapDataLayerService(map.id, mapDatalayer.datalayer_id);
    }
  }
}

async function disassociateMapPlots(map: MapWithActions): Promise<void> {
  for (const mapPlot of map.Plots ?? []) {
    if (mapPlot.actions === DeleteActions.DISASSOCIATE) {
      await dissasociateMapPlotService(map.id, mapPlot.id);
    }
  }
}

async function updateReportsAfterDisassociation(
  map: MapWithActions,
  userId: string
): Promise<void> {
  const disassociatedLayerKeys = new Set(
    (map.MapDatalayers ?? [])
      .filter((mdl) => mdl.actions === DeleteActions.DISASSOCIATE)
      .map((mdl) => mdl.key)
  );
  const disassociatedPlotIds = new Set(
    (map.Plots ?? [])
      .filter((plot) => plot.actions === DeleteActions.DISASSOCIATE)
      .map((plot) => plot.id)
  );

  for (const report of map.Reports ?? []) {
    const updatedLayers = report.layers.filter(
      (layerKey) => !disassociatedLayerKeys.has(layerKey)
    );

    const updatedPlots = report.plots.filter(
      (plotId) => !disassociatedPlotIds.has(plotId)
    );

    const hasChanges =
      updatedLayers.length !== report.layers.length ||
      updatedPlots.length !== report.plots.length;

    if (hasChanges) {
      const actualReport = await getReportByIdService(
        report.id,
        map.id,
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
  for (const report of map.Reports ?? []) {
    await deleteReportService(report.id, map.id, userId, t);
  }
}

async function deleteDataLayerPlots(
  dataLayer: IDataLayer,
  userId: string,
  t: any
): Promise<void> {
  for (const plot of dataLayer.Plots ?? []) {
    await deletePlotService(dataLayer.id, plot.id, userId, t);
  }
}
