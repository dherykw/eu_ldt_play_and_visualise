import { createPlot } from '@controllers/plot.controller';
import { createPlotSchema } from '@schemas/plot.schema';
import { FastifyInstance } from 'fastify';
import { PlotRoute } from '../types/plots.type';

export async function plotRoutes(server: FastifyInstance) {
  server.post<PlotRoute>(
    '/dataLayers/:dataLayerId/plots',
    {
      preHandler: [server.authorizeRoles(['Technician', 'Administrator'])],
      schema: createPlotSchema,
    },
    createPlot
  );
}
