// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
export function isSafeId(id: string | undefined | null): boolean {
  if (!id || typeof id !== 'string') {
    return false;
  }

  if (id.includes('://') || /^(https?|ftp|javascript|data|file):/i.test(id)) {
    return false;
  }

  if (id.includes('..') || id.includes('./') || id.includes('\\')) {
    return false;
  }

  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (uuidPattern.test(id)) {
    return true;
  }

  const safeIdPattern = /^[a-zA-Z0-9_-]+$/;
  return safeIdPattern.test(id) && id.length <= 100;
}

export function sanitizeId(id: string | undefined | null): string {
  return isSafeId(id) ? id! : '';
}
