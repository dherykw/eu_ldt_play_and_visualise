// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
export const errorResponseSchema = {
  type: 'object',
  properties: {
    error: { type: 'string' },
    details: { type: 'string' },
  },
  required: ['error'],
};

export const CookiePolicyItemSchema = {
  type: 'object',
  properties: {
    data: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          user_id: { type: 'string' },
          cookie_id: { type: 'string' },
          acceptance_datetime: { type: 'string', format: 'date-time' },
        },
      },
    },
  },
  required: ['cookie_id', 'acceptance_datetime'],
};

export const GetUserCookiesPolicyResponseSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    user_id: { type: 'string' },
    cookie_id: { type: 'string' },
    acceptance_datetime: { type: 'string', format: 'date-time' },
  },
};

export const CreateUserCookiesPolicySchema = {
  tags: ['Cookies'],
  summary: 'Saves the cookie policies accepted by the user',
  description:
    'Creates a new cookie policy for a user. This endpoint is used to record the cookies accepted by the user.',
  body: {
    type: 'array',
    items: {
      type: 'object',
      required: ['acceptance_datetime', 'cookie_id'],
      properties: {
        cookie_id: {
          type: 'string',
          description: 'Cookie ID',
        },
        acceptance_datetime: {
          type: 'string',
          format: 'date-time',
          description: 'Date of acceptance',
        },
      },
    },
    minItems: 1,
  },
  response: {
    200: {
      type: 'array',
      items: CookiePolicyItemSchema,
    },
    400: errorResponseSchema,
    500: errorResponseSchema,
  },
};

export const GetUserCookiesPolicySchema = {
  tags: ['Cookies'],
  summary: 'Retrieve the cookie policy (acepted cookies) for a specific user',
  description:
    'This endpoint retrieves the cookie policy accepted by a specific user based on their userId.',
  params: {
    type: 'object',
    properties: {
      userId: { type: 'string', description: 'The ID of the user' },
    },
    required: ['userId'],
  },
  response: {
    200: {
      type: 'array',
      items: GetUserCookiesPolicyResponseSchema,
    },
    400: errorResponseSchema,
    500: errorResponseSchema,
  },
};
