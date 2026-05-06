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
