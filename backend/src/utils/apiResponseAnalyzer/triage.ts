import { RawApiResponse, TriageResult, SUPER_TYPES } from './types';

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

export function triageResponse(
  response: RawApiResponse
): TriageResult<ArrayBuffer | Readonly<Record<string, unknown>> | string> {
  const { body, headers } = response;
  const contentType = headers['content-type']?.toLowerCase();

  if (body.byteLength === 0) {
    return { superType: SUPER_TYPES.EMPTY, payload: body };
  }

  if (contentType) {
    if (
      contentType.includes('application/json') ||
      contentType.includes('text/json')
    ) {
      const textPayload = tryDecodeText(body);
      if (textPayload !== null) {
        const jsonPayload = tryParseJson(textPayload);
        if (jsonPayload !== null) {
          return { superType: SUPER_TYPES.JSON_LIKE, payload: jsonPayload };
        }
      }
      return { superType: SUPER_TYPES.TEXT, payload: textPayload ?? '' };
    }

    if (contentType.startsWith('text/')) {
      const textPayload = tryDecodeText(body);
      return { superType: SUPER_TYPES.TEXT, payload: textPayload ?? '' };
    }

    return { superType: SUPER_TYPES.BINARY, payload: body };
  }

  const textAttempt = tryDecodeText(body);
  if (textAttempt !== null) {
    const jsonAttempt = tryParseJson(textAttempt);
    if (jsonAttempt !== null) {
      return { superType: SUPER_TYPES.JSON_LIKE, payload: jsonAttempt };
    }
    return { superType: SUPER_TYPES.TEXT, payload: textAttempt };
  }

  return { superType: SUPER_TYPES.BINARY, payload: body };
}
