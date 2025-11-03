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
    return 'CORSError';
  }

  const isStyleSpecError = /^(layers|sources|sprite|glyphs|light|transition)[.[]/.test(
    lowerCaseMessage,
  );
  const isParseError = lowerCaseMessage.includes('failed to parse style');
  const isExpressionError = lowerCaseMessage.includes('expression parse error');

  if (isStyleSpecError || isParseError || isExpressionError) {
    return 'StyleValidationError';
  }

  // eslint-disable-next-line prettier/prettier
  const isWebGLError = lowerCaseMessage.includes('webgl') || lowerCaseMessage.includes('failed to create context');

  if (isWebGLError) {
    return 'WebGLError';
  }

  return 'UnknownError';
};

export const getMapLibreErrorDetails = (errorEvent: MapLibreErrorEvent): MapLibreErrorMessage => {
  const originalMessage = errorEvent?.error?.message ?? 'An unknown error occurred.';

  let type: string;

  if (errorEvent.error && originalMessage.includes('AJAXError')) {
    type = 'AJAXError';
  } else if (errorEvent.sourceId) {
    type = 'SourceError';
  } else {
    type = getErrorTypeFromMessage(originalMessage);
  }

  const domain = getDomainFromError(errorEvent);
  let finalMessage: string;

  if (type === 'CORSError') {
    finalMessage = 'CORSError: Blocked by CORS policy';
  } else if (type === 'AJAXError') {
    const regex = /AJAXError:\s(.*?)\s\(/;
    const match = regex.exec(originalMessage);
    const ajaxErrorMessage = match ? match[1] : 'Ajax error';
    finalMessage = `AJAXError: ${ajaxErrorMessage}`;
  } else {
    finalMessage = originalMessage;
  }
  if (domain) {
    finalMessage += ` from ${domain}`;
  }
  finalMessage = finalMessage.trim();

  return {
    type,
    domain,
    message: finalMessage,
  };
};

export const getUniqueErrorMessages = (
  errorDetails: MapLibreErrorMessage[],
): { message: string; id: string }[] => {
  const uniqueMessages = new Map<string, { message: string; id: string }>();

  errorDetails.forEach((detail) => {
    const id = detail?.message?.toLowerCase().replaceAll(/[\s().{}-]/g, '');
    if (!uniqueMessages.has(id)) {
      uniqueMessages.set(id, { message: detail?.message?.trim(), id });
    }
  });

  return Array.from(uniqueMessages.values());
};
