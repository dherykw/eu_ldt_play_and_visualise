// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { MapScope } from "../types/map.types.js";
import { Roles } from "../types/roles.enum.js";
import { authProvider } from "../providers/provider-resolver.js";

export enum AccessTypeEnum {
  READ = 'READ',
  WRITE = 'WRITE',
}

type AccessType = keyof typeof AccessTypeEnum;

export function hasAccessToRecord(action: AccessType, data: { owner: string; scope: MapScope }, userId: string | null, roles: string[]): boolean {
    const isAdmin = roles.includes(Roles.ADMIN);
    const isTechnician = roles.includes(Roles.TECHNICIAN);
    const isOwner = userId === data.owner;
    const isPublic = data.scope === MapScope.PUBLIC;

    if (action === AccessTypeEnum.READ) {
        return isPublic || isTechnician || isAdmin;
    }

    return isAdmin || (isTechnician && isOwner);
}

export function hasReadAccess(
  data: Array<{ owner: string; scope: MapScope }>,
  userId: string | null,
  roles: string[]
): boolean {
  const isAdmin = roles.includes(Roles.ADMIN);
  const isTechnician = roles.includes(Roles.TECHNICIAN);

  if (data.length === 0) {
    return isAdmin || isTechnician;
  }

  return data.some((map) =>
    hasAccessToRecord(AccessTypeEnum.READ, map, userId, roles)
  );
}

export const getUserInfoSummary = async (accessToken: string | undefined) => {
  let userId;
  let userRoles: string[] = [];
  try {
    const { userInfo, roles } = await authProvider.getUserInfo(accessToken);
    userId = userInfo.sub;
    userRoles = roles;
  } catch {
    userId = null;
  }
  return { userId, userRoles };
};

function processValue(value: unknown, newPrefix: string): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => `${newPrefix}.${item}`);
  }
  
  if (typeof value === 'object' && value !== null) {
    return flattenToPaths(value, newPrefix);
  }
  
  return [newPrefix];
}

function flattenToPaths(obj: unknown, prefix = ''): string[] {
  if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) {
    return [];
  }

  const paths: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const newPrefix = prefix ? `${prefix}.${key}` : key;
    paths.push(...processValue(value, newPrefix));
  }

  return paths;
}

export const getUserPermissions = (decodedAccessToken: Record<string, unknown>) => {
  const topLevelObjects = Object.fromEntries(
    Object.entries(decodedAccessToken).filter(
      ([_, value]) => typeof value === 'object' && value !== null && !Array.isArray(value)
    )
  );

  const topLevelKeysToInclude = ['aud', 'scope', 'groups', 'roles', 'scp', 'permissions', 'app_metadata'];

  const paths = flattenToPaths(topLevelObjects);

  topLevelKeysToInclude.forEach(key => {
    const value = decodedAccessToken[key];
    if (value !== undefined) {
      if (typeof value === 'string') {
        paths.push(`${key}.${value}`);
      } else if (Array.isArray(value)) {
        paths.push(...value.map(item => `${key}.${item}`));
      }
    }
  });

  const keysToExclude = ['resource_access.realm-management'];
  const result = paths.filter(path => !keysToExclude.some(excludeKey => path.startsWith(excludeKey)));

  return result;
}