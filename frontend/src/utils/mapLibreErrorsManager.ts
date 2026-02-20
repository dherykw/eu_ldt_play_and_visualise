// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { MapLibreErrorMessage, MapLibreErrorEvent } from '../components/Maps/maps.interfaces';

const tryParseDomain = (urlString: string | undefined | null): string | null => {
  try {
    return urlString ? new URL(urlString).hostname : null;
  } catch {
    return null;
  }
};

const getDomainFromError = (errorEvent: MapLibreErrorEvent): string | null => {
  const urlFromMessage = errorEvent?.error?.message?.match(/(https?:\/\/[^\s'"]+)/)?.[0];

  return tryParseDomain(errorEvent?.error?.url) ?? tryParseDomain(urlFromMessage);
};

const getErrorTypeFromMessage = (message: string): string => {
  const lowerCaseMessage = message.toLowerCase();

  if (lowerCaseMessage.includes('cors policy')) {
    return 'corsError';
  }

  const isStyleSpecError = /^(layers|sources|sprite|glyphs|light|transition)[.[]/.test(
    lowerCaseMessage,
  );
  const isParseError = lowerCaseMessage.includes('failed to parse style');
  const isExpressionError = lowerCaseMessage.includes('expression parse error');

  if (isStyleSpecError || isParseError || isExpressionError) {
    return 'styleError';
  }

  const isWebGLError =
    lowerCaseMessage.includes('webgl') || lowerCaseMessage.includes('failed to create context');

  if (isWebGLError) {
    return 'webGLError';
  }

  return 'unknownError';
};

export const getMapLibreErrorDetails = (errorEvent: MapLibreErrorEvent): MapLibreErrorMessage => {
  const originalMessage = errorEvent?.error?.message ?? 'unknownError';

  let type: string;

  if (errorEvent.error && originalMessage.includes('AJAXError')) {
    type = 'fetchError';
  } else if (errorEvent.sourceId) {
    type = 'sourceError';
  } else {
    type = getErrorTypeFromMessage(originalMessage);
  }

  const domain = getDomainFromError(errorEvent);

  return {
    type,
    domain,
  };
};

export const getUniqueErrorMessages = (
  errorDetails: MapLibreErrorMessage[],
): MapLibreErrorMessage[] => {
  const uniqueMessages = new Map<string, MapLibreErrorMessage>();

  errorDetails.forEach((detail) => {
    const id = `${detail.type}${detail?.domain}`.toLowerCase().trim();
    if (!uniqueMessages.has(id)) {
      uniqueMessages.set(id, { ...detail });
    }
  });

  return Array.from(uniqueMessages.values());
};
