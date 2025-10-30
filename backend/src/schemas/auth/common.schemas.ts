// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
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
