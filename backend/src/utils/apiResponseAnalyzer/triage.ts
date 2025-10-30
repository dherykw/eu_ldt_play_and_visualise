// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { RawApiResponse, TriageResult, SUPER_TYPES } from './types.js';

function tryDecodeText(buffer: ArrayBuffer): string | null {
  try {
    const decoder = new TextDecoder('utf-8', { fatal: true });
    return decoder.decode(buffer);
  } catch {
    return null;
  }
}

function tryParseJson(text: string): Readonly<Record<string, unknown>> | null {
  try {
    const parsed = JSON.parse(text);
    return typeof parsed === 'object' && parsed !== null ? parsed : null;
  } catch {
    return null;
  }
}

function handleContentType(
  contentType: string,
  body: ArrayBuffer,
  textPayload: string | null,
  jsonPayload: Readonly<Record<string, unknown>> | null
): TriageResult<
  ArrayBuffer | Readonly<Record<string, unknown>> | string
> | null {
  // Prioritize JSON_LIKE if the payload is valid JSON, regardless of content-type
  if (jsonPayload !== null) {
    return { superType: SUPER_TYPES.JSON_LIKE, payload: jsonPayload };
  }

  if (contentType.includes('json')) {
    return { superType: SUPER_TYPES.TEXT, payload: textPayload ?? '' };
  }

  if (contentType.startsWith('text/')) {
    return { superType: SUPER_TYPES.TEXT, payload: textPayload ?? '' };
  }

  return { superType: SUPER_TYPES.BINARY, payload: body };
}

export function triageResponse(
  response: RawApiResponse
): TriageResult<ArrayBuffer | Readonly<Record<string, unknown>> | string> {
  const { body, headers } = response;
  const contentType = headers['content-type']?.toLowerCase();

  if (body.byteLength === 0) {
    return { superType: SUPER_TYPES.EMPTY, payload: body };
  }

  const textPayload = tryDecodeText(body);
  const jsonPayload = textPayload ? tryParseJson(textPayload) : null;

  if (contentType) {
    const result = handleContentType(
      contentType,
      body,
      textPayload,
      jsonPayload
    );
    if (result) {
      return result;
    }
  }

  // If no content type, try to infer from payload
  if (jsonPayload !== null) {
    return { superType: SUPER_TYPES.JSON_LIKE, payload: jsonPayload };
  }

  if (textPayload !== null) {
    return { superType: SUPER_TYPES.TEXT, payload: textPayload };
  }

  return { superType: SUPER_TYPES.BINARY, payload: body };
}
