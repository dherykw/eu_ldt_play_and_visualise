import {
  createPlot,
  findDataLayerByName,
  listPlotById,
  listPlots,
} from '@controllers/plot.controller';
import {
  createPlotSchema,
  findPlotByNameSchema,
  listPlotByIdSchema,
  listPlotsSchema,
} from '@schemas/plot.schema';
import { FastifyInstance } from 'fastify';
import { PlotListRoute, PlotRoute } from '../types/plots.type';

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
}
