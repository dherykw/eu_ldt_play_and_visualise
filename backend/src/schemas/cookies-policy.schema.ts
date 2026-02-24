// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Pablo Bruixola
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
      example: [
        {
          data: [
            {
              id: 'd3e4f5g6-h7i8-9012-jklm-n34567890123',
              user_id: '1234567890',
              cookie_id: 'analytics_cookie',
              acceptance_datetime: '2026-01-29T10:30:00.000Z',
            },
          ],
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Validation error',
          details: 'Missing required fields',
        },
      ],
    },
    500: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Internal server error',
          details: 'Failed to save cookie policy',
        },
      ],
    },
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
      example: [
        {
          id: 'd3e4f5g6-h7i8-9012-jklm-n34567890123',
          user_id: 'user123',
          cookie_id: 'analytics_cookie',
          acceptance_datetime: '2026-01-29T10:30:00.000Z',
        },
        {
          id: 'e4f5g6h7-i8j9-0123-klmn-o45678901234',
          user_id: 'user123',
          cookie_id: 'marketing_cookie',
          acceptance_datetime: '2026-01-29T10:30:00.000Z',
        },
      ],
    },
    400: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Bad request',
          details: 'Invalid user ID',
        },
      ],
    },
    500: {
      ...errorResponseSchema,
      example: [
        {
          error: 'Internal server error',
          details: 'Failed to retrieve cookie policy',
        },
      ],
    },
  },
};

export const UpdateUserCookiesPolicySchema = {
  tags: ['Cookies'],
  summary: 'Updates the cookie policies for the authenticated user',
  description:
    'Updates the cookie policy for a user by removing existing preferences and creating new ones. This endpoint is used when the user changes their cookie preferences.',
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
      type: 'object',
      properties: {
        data: {
          type: 'array',
          items: CookiePolicyItemSchema,
        },
      },
      example: {
        data: [
          {
            id: 'd3e4f5g6-h7i8-9012-jklm-n34567890123',
            user_id: '1234567890',
            cookie_id: 'analytics_cookie',
            acceptance_datetime: '2026-01-29T10:30:00.000Z',
          },
        ],
      },
    },
    400: {
      ...errorResponseSchema,
      example: {
        error: 'Validation error',
        details: 'Missing required fields',
      },
    },
    500: {
      ...errorResponseSchema,
      example: {
        error: 'Internal server error',
        details: 'Failed to update cookie policy',
      },
    },
  },
};
