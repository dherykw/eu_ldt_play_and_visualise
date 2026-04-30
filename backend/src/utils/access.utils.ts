// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { MapScope } from "../types/map.types.js";
import { MapResponse } from "./maps.mapper.js";
import { Roles } from "../types/roles.enum.js";
import { authProvider } from "../providers/provider-resolver.js";

export enum AccessTypeEnum {
  READ = 'READ',
  WRITE = 'WRITE',
}

type AccessType = keyof typeof AccessTypeEnum;

export function hasAccessToRecord(action: AccessType, mapData: MapResponse, userId: string | null, roles: string[]): boolean {
    const isAdmin = roles.includes(Roles.ADMIN);
    const isTechnician = roles.includes(Roles.TECHNICIAN);
    const isOwner = userId === mapData.owner;
    const isPublic = mapData.scope === MapScope.PUBLIC;

    if (action === 'READ') {
        return isPublic || isTechnician || isAdmin;
    }

    return isAdmin || (isTechnician && isOwner);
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
