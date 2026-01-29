// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { FastifySchema } from 'fastify';
import {
  BaseErrorSchemaPart,
  DetailedErrorSchemaPart,
} from '../auth/common.schemas.js';

export const GetToolsSchema: FastifySchema = {
  tags: ['Tools'],
  summary: 'Get list of available tools',
  description: `
    Retrieves a list of available tools from an external API.
    Functionality is disabled if TOOLS_LIST_API environment variable is not set,
    has no value, the external API call fails, or the current user has no roles.
  `,
  response: {
    200: {
      oneOf: [
        {
          type: 'object',
          description: 'List of tools grouped by categories',
          properties: {
            groups: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  order: { type: 'number' },
                  applications: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        order: { type: 'number' },
                        name: { type: 'string' },
                        url: { type: 'string' },
                        icon: { type: 'string', nullable: true },
                      },
                      required: ['order', 'name', 'url'],
                    },
                  },
                },
                required: ['name', 'order', 'applications'],
              },
            },
          },
          required: ['groups'],
          example: [
            {
              groups: [
                {
                  name: 'Security',
                  order: 1,
                  applications: [
                    {
                      order: 1,
                      name: 'AI Notebook',
                      url: 'https://ain-int.ldttoolbox.app/assets/',
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          type: 'boolean',
          description: 'Indicates if the functionality is disabled',
          enum: [false],
          example: [false],
        },
      ],
    },
    401: {
      ...BaseErrorSchemaPart,
      description:
        'Authentication error. The access token is missing or expired.',
      example: [{ error: 'Access token is missing or expired' }],
    },
    500: {
      ...DetailedErrorSchemaPart,
      description: 'Error fetching tools information from the external API.',
      example: [
        {
          error: 'Failed to fetch tools info',
          detail: 'Error message from external API or internal processing',
        },
      ],
    },
  },
};
