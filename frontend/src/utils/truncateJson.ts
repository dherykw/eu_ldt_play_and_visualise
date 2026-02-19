// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
export const truncateJson = (value: unknown, maxLength = 150): string => {
  const jsonStr = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  if (jsonStr.length <= maxLength) return jsonStr;
  const closing = jsonStr.trimStart().startsWith('{') ? '\n}' : '\n]';
  return `${jsonStr.substring(0, maxLength)}...\n${closing}`;
};
