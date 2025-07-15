import {
  createPlot,
  listPlotById,
  listPlots,
} from '@controllers/plot.controller';
import {
  createPlotSchema,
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
}
