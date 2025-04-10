export const CreateUserCookiesPolicySchema = {
  tags: ['Cookies Policy'],
  summary: 'Saves the cookie policy accepted by the user',
  description: 'This endpoint saves the cookie policy accepted by the user',
  body: {
    type: 'object',
    required: ['userId', 'municipalityId', 'content', 'date'],
    properties: {
      userId: {
        type: 'string',
        minLength: 1,
        description: 'user ID',
      },
      municipalityId: {
        type: 'string',
        minLength: 1,
        description: 'municipality ID',
      },
      content: {
        type: 'string',
        minLength: 1,
        description: 'policy content',
      },
      date: {
        type: 'string',
        // format: 'date-time',
        description: 'date of acceptance',
      },
    },
  },
  response: {
    200: {
      description: 'Successful response',
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: 'Cookie policy created successfully',
        },
        data: {
          type: 'object',
          properties: {
            userId: { type: 'string' },
            municipalityId: { type: 'string' },
            content: { type: 'string' },
            date: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
    400: {
      description: 'Bad Request',
      type: 'object',
      properties: {
        statusCode: { type: 'integer', example: 400 },
        error: { type: 'string', example: 'Bad Request' },
        message: {
          type: 'string',
          example: "body must have required property 'userId'",
        },
      },
    },
  },
};

export const GetUserCookiesPolicySchema = {
  tags: ['Cookies Policy'],
  summary: 'Retrieve the cookie policy for a specific user',
  description:
    'This endpoint retrieves the cookie policy accepted by a specific user based on their userId',
  params: {
    type: 'object',
    properties: {
      userId: { type: 'string', description: 'The ID of the user' },
    },
    required: ['userId'],
  },
  response: {
    200: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        data: {
          type: 'object',
          properties: {
            id: { type: 'number' },
            user_id: { type: 'string' },
            municipality_id: { type: 'string' },
            content: { type: 'string' },
            date: { type: 'string', format: 'date-time' },
          },
          required: ['user_id', 'municipality_id', 'content', 'date'],
        },
      },
    },
  },
};
