// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */

import { FastifyInstance } from 'fastify';
import {
  createReport,
  getReports,
  getReportById,
  getReportByName,
  listReports,
  updateReport,
  deleteReport,
  getReportFile,
} from '@controllers/report.controller.js';
import {
  createReportSchema,
  getReportsSchema,
  getReportByIdSchema,
  getReportByNameSchema,
  listReportsSchema,
  updateReportSchema,
  deleteReportSchema,
  getReportFileSchema,
} from '@schemas/report.schema.js';
import { ReportBody } from '../types/report.types.js';
import { Roles } from '../types/roles.enum.js';
import { FilterRoute } from '../types/filter.type.js';

export async function reportRoutes(server: FastifyInstance) {
  server.get<{
    Params: { mapId: string; reportId: string };
  }>(
    '/maps/:mapId/reports/:reportId',
    {
      preHandler: [
        server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN, Roles.USER]),
      ],
      schema: getReportByIdSchema,
    },
    getReportById
  );

  server.get<{
    Params: { mapId: string; name: string };
  }>(
    '/maps/:mapId/reports/name/:name',
    {
      preHandler: [
        server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN, Roles.USER]),
      ],
      schema: getReportByNameSchema,
    },
    getReportByName
  );

  server.get<FilterRoute>(
    '/reports',
    {
      preHandler: [
        server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN, Roles.USER]),
      ],
      schema: listReportsSchema,
    },
    listReports
  );

  server.get<{
    Params: { mapId: string };
  }>(
    '/maps/:mapId/reports',
    {
      preHandler: [
        server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN, Roles.USER]),
      ],
      schema: getReportsSchema,
    },
    getReports
  );

  server.post<{
    Params: { mapId: string };
    Body: ReportBody;
  }>(
    '/maps/:mapId/reports',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: createReportSchema,
    },
    createReport
  );

  server.put<{
    Params: { mapId: string; reportId: string };
    Body: ReportBody;
  }>(
    '/maps/:mapId/reports/:reportId',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: updateReportSchema,
    },
    updateReport
  );

  server.delete<{
    Params: { mapId: string; reportId: string };
  }>(
    '/maps/:mapId/reports/:reportId',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: deleteReportSchema,
    },
    deleteReport
  );

  server.get<{
    Params: { mapId: string; reportId: string };
  }>(
    '/maps/:mapId/reports/:reportId/file',
    {
      preHandler: [server.authorizeRoles([Roles.ADMIN, Roles.TECHNICIAN])],
      schema: getReportFileSchema,
    },
    getReportFile
  );
}
