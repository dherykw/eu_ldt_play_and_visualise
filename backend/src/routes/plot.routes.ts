// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import {
  checkPlotDependencies,
  createPlot,
  deletePlot,
  exportPlotAsDataFile,
  exportPlotAsImage,
  findDataLayerByName,
  listPlotById,
  listPlots,
  publishPlot,
  updatePlot,
} from '@controllers/plot.controller.js';
import {
  checkPlotDependenciesSchema,
  createPlotSchema,
  deletePlotSchema,
  exportPlotDataSchema,
  exportPlotImageSchema,
  findPlotByNameSchema,
  listPlotByIdSchema,
  listPlotsSchema,
  publishPlotSchema,
  updatePlotSchema,
} from '@schemas/plot.schema.js';
import { FastifyInstance } from 'fastify';
import { PublishPlotRoute } from '../types/marketplace.type.js';
import {
  PlotExportRoute,
  PlotImageExportRoute,
  PlotListRoute,
  PlotRoute,
} from '../types/plots.type.js';
import { Roles } from '../types/roles.enum.js';

export async function plotRoutes(server: FastifyInstance) {
  server.post<PlotRoute>(
    '/dataLayers/:dataLayerId/plots',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: createPlotSchema,
    },
    createPlot
  );

  server.get<PlotListRoute>(
    '/dataLayers/:dataLayerId/plots',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: listPlotsSchema,
    },
    listPlots
  );

  server.get<PlotRoute>(
    '/dataLayers/:dataLayerId/plots/:plotId',
    { schema: listPlotByIdSchema },
    listPlotById
  );

  server.get<PlotRoute>(
    '/dataLayers/:dataLayerId/plots/name/:plotName',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: findPlotByNameSchema,
    },
    findDataLayerByName
  );

  server.put<PlotRoute>(
    '/dataLayers/:dataLayerId/plots/:plotId',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: updatePlotSchema,
    },
    updatePlot
  );

  server.delete<PlotRoute>(
    '/dataLayers/:dataLayerId/plots/:plotId',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: deletePlotSchema,
    },
    deletePlot
  );

  server.get<PlotExportRoute>(
    '/dataLayers/:dataLayerId/plots/:plotId/export',
    { schema: exportPlotDataSchema },
    exportPlotAsDataFile
  );

  server.get<PlotImageExportRoute>(
    '/dataLayers/:dataLayerId/plots/:plotId/export/image',
    { schema: exportPlotImageSchema },
    exportPlotAsImage
  );

  server.get<PlotRoute>(
    '/dataLayers/:dataLayerId/plots/:plotId/check-dependencies',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: checkPlotDependenciesSchema,
    },
    checkPlotDependencies
  );

  server.post<PublishPlotRoute>(
    '/plots/:plotId/publish',
    {
      preValidation: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: publishPlotSchema,
    },
    publishPlot
  );
}
