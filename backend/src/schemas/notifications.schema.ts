// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { FastifySchema } from 'fastify';
import { errorResponse400, errorResponse500 } from './common-schemas.js';

export const createNotificationSchema: FastifySchema = {
  tags: ['Notifications'],
  summary: 'Create a new notification',
  description:
    'Creates a new notification for a specific data layer using an API key.',
  params: {
    type: 'object',
    properties: {
      DATALAYER_ID: {
        type: 'string',
        description: 'ID of the data layer',
      },
      API_KEY: {
        type: 'string',
        description: 'API key for authentication',
      },
    },
    required: ['DATALAYER_ID', 'API_KEY'],
  },
  response: {
    200: {
      description: 'Notification created successfully',
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: 'Notification created successfully',
        },
      },
      example: { message: 'Notification received' },
    },
    ...errorResponse500,
    ...errorResponse400
  },
};
