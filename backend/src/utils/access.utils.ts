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

interface User {
  id: string | null;
  roles: string[];
  permissions: string[];
}

interface Data {
  owner: string;
  scope: MapScope;
  restricted_read?: string[];
  restricted_write?: string[];
}

function hasMatchingPermission(userPermissions: string[], allowedPermissions?: string[]): boolean {
    if (!allowedPermissions || allowedPermissions.length === 0) {
        return false;
    }
    return userPermissions.some(perm => allowedPermissions.includes(perm));
}

function hasRestrictedReadAccess(user: User, data: Data): boolean {
    const { restricted_read, restricted_write } = data;
    const isTechnician = user.roles.includes(Roles.TECHNICIAN);
    
    const hasReadPerm = hasMatchingPermission(user.permissions, restricted_read);
    const hasWritePerm = hasMatchingPermission(user.permissions, restricted_write);
    
    if (hasReadPerm || hasWritePerm) {
        return true;
    }
    
    return isTechnician && (!restricted_read || restricted_read.length === 0);
}

function hasRestrictedWriteAccess(user: User, data: Data): boolean {
    const isTechnician = user.roles.includes(Roles.TECHNICIAN);
    return isTechnician && hasMatchingPermission(user.permissions, data.restricted_write);
}

export function hasAccessToRecord(action: AccessType, data: Data, user: User): boolean {
    const isAdmin = user.roles.includes(Roles.ADMIN);
    const isOwner = user.id === data.owner;

    if (isAdmin || isOwner) {
        return true;
    }

    const { scope } = data;

    if (action === AccessTypeEnum.READ) {
        if (scope === MapScope.PUBLIC) {
            return true;
        }
        
        if (scope === MapScope.PRIVATE) {
            return user.roles.includes(Roles.TECHNICIAN);
        }
        
        return hasRestrictedReadAccess(user, data);
    }

    return scope === MapScope.RESTRICTED && hasRestrictedWriteAccess(user, data);
}

export function hasReadAccess(
  data: Array<{ owner: string; scope: MapScope; restricted_read?: string[]; restricted_write?: string[] }>,
  userId: string | null,
  roles: string[],
  permissions: string[] = []
): boolean {
  const isAdmin = roles.includes(Roles.ADMIN);
  const isTechnician = roles.includes(Roles.TECHNICIAN);

  if (data.length === 0) {
    return isAdmin || isTechnician;
  }

  return data.some((map) =>
    getReadWriteAccess(map, userId, roles, permissions).hasReadAccess
  );
}

export const getReadWriteAccess = (
  data: Data,
  userId: string | null,
  userRoles: string[],
  permissions: string[]
) => {
  const hasAccess = hasAccessToRecord(AccessTypeEnum.READ, data, {
    id: userId,
    roles: userRoles,
    permissions,
  });

  const hasWriteAccess = hasAccessToRecord(AccessTypeEnum.WRITE, data, {
    id: userId,
    roles: userRoles,
    permissions,
  });

  const hasReadAccess = hasAccess || hasWriteAccess;

  return { hasReadAccess, hasWriteAccess };
};

export const getUserInfoSummary = async (accessToken: string | undefined) => {
  let userId;
  let userRoles: string[] = [];
  let permissions: string[] = [];
  try {
    const { userInfo, roles } = await authProvider.getUserInfo(accessToken);
    userId = userInfo.sub;
    userRoles = roles;
    permissions = getUserPermissions(userInfo);
  } catch {
    userId = null;
  }
  return { userId, userRoles, permissions };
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

const processStringValue = (key: string, value: string): string[] => {
  const shouldSplitBySpace = key === 'scope' || key === 'scp';
  
  if (shouldSplitBySpace) {
    const items = value.split(' ').filter(item => item.length > 0);
    return items.map(item => `${key}.${item}`);
  }
  
  return [`${key}.${value}`];
};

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
    if (value === undefined) return;
    
    if (typeof value === 'string') {
      paths.push(...processStringValue(key, value));
    } else if (Array.isArray(value)) {
      paths.push(...value.map(item => `${key}.${item}`));
    }
  });

  const keysToExclude = [
    'resource_access.realm-management',
    'resource_access.account',
    'realm_access.roles',
  ];
  const result = paths.filter(path => !keysToExclude.some(excludeKey => path.startsWith(excludeKey)));

  return result;
}