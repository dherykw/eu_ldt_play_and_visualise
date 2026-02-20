// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
export default function formatString(input: string): string {
  if (!input || typeof input !== 'string') return '';

  return input
    .replaceAll('_', ' ')
    .toLowerCase()
    .replaceAll(/\b\w/g, (char) => char.toUpperCase());
}

export function formatStringtoCamelCaseSingular(text: string): string {
  const camelCase = text.charAt(0).toLowerCase() + text.slice(1);
  return camelCase.replace(/s$/, '');
}

export function formatCamelCaseToTitleCaseSingular(input: string): string {
  if (!input || typeof input !== 'string') return '';

  const singular = input.replace(/s$/, '');

  const withSpaces = singular.replaceAll(/([A-Z])/g, ' $1').trim();

  return withSpaces.replaceAll(/\b\w/g, (char) => char.toUpperCase());
}

export const truncateJson = (value: unknown, maxLength = 150): string => {
  const jsonStr = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  if (jsonStr.length <= maxLength) return jsonStr;
  const closing = jsonStr.trimStart().startsWith('{') ? '\n}' : '\n]';
  return `${jsonStr.substring(0, maxLength)}...\n${closing}`;
};
