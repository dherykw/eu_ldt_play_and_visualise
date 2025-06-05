export const ErrorProperty = {
  error: { type: 'string' },
} as const;

export const BaseErrorSchemaPart = {
  type: 'object',
  properties: ErrorProperty,
  required: ['error'],
} as const;

export const DetailedErrorSchemaPart = {
  type: 'object',
  properties: {
    ...ErrorProperty,
    detail: { type: 'string' },
  },
  required: ['error', 'detail'],
} as const;

export const MessageProperty = {
  message: { type: 'string' },
} as const;

export const SuccessMessageSchemaPart = {
  type: 'object',
  properties: MessageProperty,
  required: ['message'],
} as const;
