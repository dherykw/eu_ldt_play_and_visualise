import { FastifyInstance } from 'fastify';
import {
  createReport,
  getReports,
  getReportById,
} from '@controllers/report.controller.js';
import {
  createReportSchema,
  getReportsSchema,
  getReportByIdSchema,
} from '@schemas/report.schema.js';
import { Roles } from '../types/roles.enum.js';

export async function reportRoutes(server: FastifyInstance) {
  server.post<{
    Params: { mapId: string };
    Body: {
      name: string;
      description: string;
      owner: string;
      recurrence: string;
      template: string;
      content?: object;
      configuration?: object;
    };
  }>(
    '/maps/:mapId/reports',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: createReportSchema,
    },
    createReport
  );

  server.get<{
    Params: { mapId: string };
    Querystring: {
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'ASC' | 'DESC';
    };
  }>(
    '/maps/:mapId/reports',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: getReportsSchema,
    },
    getReports
  );

  server.get<{
    Params: { mapId: string; reportId: string };
  }>(
    '/maps/:mapId/reports/:reportId',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: getReportByIdSchema,
    },
    getReportById
  );
}
