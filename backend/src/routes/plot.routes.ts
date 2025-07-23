import {
  createPlot,
  deletePlot,
  findDataLayerByName,
  listPlotById,
  listPlots,
  updatePlot,
} from '@controllers/plot.controller.js';
import {
  createPlotSchema,
  deletePlotSchema,
  findPlotByNameSchema,
  listPlotByIdSchema,
  listPlotsSchema,
  updatePlotSchema,
} from '@schemas/plot.schema.js';
import { FastifyInstance } from 'fastify';
import { PlotListRoute, PlotRoute } from '../types/plots.type.js';

export async function plotRoutes(server: FastifyInstance) {
  server.post<PlotRoute>(
    '/dataLayers/:dataLayerId/plots',
    {
      preHandler: [server.authorizeRoles(['Technician', 'Administrator'])],
      schema: createPlotSchema,
    },
    createPlot
  );

  server.get<PlotListRoute>(
    '/dataLayers/:dataLayerId/plots',
    {
      preHandler: [server.authorizeRoles(['Technician', 'Administrator'])],
      schema: listPlotsSchema,
    },
    listPlots
  );

  server.get<PlotRoute>(
    '/dataLayers/:dataLayerId/plots/:plotId',
    {
      preHandler: [server.authorizeRoles(['Technician', 'Administrator'])],
      schema: listPlotByIdSchema,
    },
    listPlotById
  );

  server.get<PlotRoute>(
    '/dataLayers/:dataLayerId/plots/name/:plotName',
    {
      preHandler: [server.authorizeRoles(['Technician', 'Administrator'])],
      schema: findPlotByNameSchema,
    },
    findDataLayerByName
  );

  server.put<PlotRoute>(
    '/dataLayers/:dataLayerId/plots/:plotId',
    {
      preHandler: [server.authorizeRoles(['Technician', 'Administrator'])],
      schema: updatePlotSchema,
    },
    updatePlot
  );

  server.delete<PlotRoute>(
    '/dataLayers/:dataLayerId/plots/:plotId',
    {
      preHandler: [server.authorizeRoles(['Technician', 'Administrator'])],
      schema: deletePlotSchema,
    },
    deletePlot
  );
}
