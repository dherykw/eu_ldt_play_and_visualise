// export const CreateUserCookiesPolicySchema = {
//   tags: ['Cookies Policy'],
//   summary: 'Saves the cookie policy accepted by the user',
//   description: 'This endpoint saves the cookie policy accepted by the user',
//   body: {
//     type: 'object',
//     required: ['user_id', 'acceptance_datetime', 'cookie_id'],
//     properties: {
//       user_id: {
//         type: 'string',
//         minLength: 1,
//         description: 'user ID',
//       },
//       cookie_id: {
//         type: 'string',
//         description: 'Array of cookie IDs',
//       },
//       acceptance_datetime: {
//         type: 'string',
//         format: 'date-time',
//         description: 'date of acceptance',
//       },
//     },
//   },
//   response: {
//     200: {
//       description: 'Successful response',
//       type: 'object',
//       properties: {
//         message: {
//           type: 'string',
//           example: 'Cookie policy created successfully',
//         },
//         data: {
//           type: 'object',
//           properties: {
//             id: { type: 'string' },
//             user_id: { type: 'string' },
//             cookie_id: { type: 'string' },
//             acceptance_datetime: { type: 'string', format: 'date-time' },
//           },
//         },
//       },
//     },
//     400: {
//       description: 'Bad Request',
//       type: 'object',
//       properties: {
//         statusCode: { type: 'integer', example: 400 },
//         error: { type: 'string', example: 'Bad Request' },
//         message: {
//           type: 'string',
//           example: "body must have required property 'userId'",
//         },
//       },
//     },
//   },
// };

export const CreateUserCookiesPolicySchema = {
  tags: ['Cookies Policy'],
  summary: 'Saves the cookie policies accepted by the user',
  description:
    'This endpoint saves multiple cookie policies accepted by the user',
  body: {
    type: 'array', // Cambiado de 'object' a 'array'
    items: {
      type: 'object',
      required: ['user_id', 'acceptance_datetime', 'cookie_id'],
      properties: {
        user_id: {
          type: 'string',
          minLength: 1,
          description: 'User ID',
        },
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
    minItems: 1, // Opcional: asegura que el array no esté vacío
  },
  response: {
    200: {
      description: 'Successful response',
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: 'Cookie policies created successfully',
        },
        data: {
          type: 'array', // Cambiado de 'object' a 'array'
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              user_id: { type: 'string' },
              cookie_id: { type: 'string' },
              acceptance_datetime: { type: 'string', format: 'date-time' },
            },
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
          example: 'body must be array of objects with required properties',
        },
      },
    },
  },
};

export const GetUserCookiesPolicySchema = {
  tags: ['Cookies Policy'],
  summary: 'Retrieve the cookie policy for a specific user',
  description:
    'This endpoint retrieves the cookie policy accepted by a specific user based on their userId. If the user is not found, a 404 error is returned. Else, a 200 response is returned with user cookiePolicy data.',
  params: {
    type: 'object',
    properties: {
      user_id: { type: 'string', description: 'The ID of the user' },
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
            id: { type: 'string' },
            user_id: { type: 'string' },
            cookie_id: { type: 'string' },
            acceptance_datetime: { type: 'string', format: 'date-time' },
          },
          required: ['user_id', 'cookie_id', 'acceptance_datetime'],
        },
      },
    },
  },
};
