// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  hasAccessToRecord,
  hasReadAccess,
  AccessTypeEnum,
  getUserInfoSummary,
  getUserPermissions,
} from '../../../src/utils/access.utils.js';
import { MapScope } from '../../../src/types/map.types.js';
import { MapResponse } from '../../../src/utils/maps.mapper.js';
import { Roles } from '../../../src/types/roles.enum.js';
import { authProvider } from '../../../src/providers/provider-resolver.js';

vi.mock('../../../src/providers/provider-resolver.js');

const TEST_MAP_DATA: MapResponse = {
  id: '123',
  name: 'Test Map',
  owner: 'owner',
  scope: MapScope.PRIVATE,
  description: 'A test map',
  style_url: 'style_url',
  map_image: 'map_image',
  municipalities: [],
  layers: [],
  plots: [],
  actions: {
    readOnly: false,
    reports: true
  }
};

const TEST_CASES_BY_USER_TYPE = [
  {
    userType: 'Anonymous user',
    userId: null,
    roles: [],
    cases: [
      { action: AccessTypeEnum.READ, scope: MapScope.PUBLIC, expected: true },
      { action: AccessTypeEnum.READ, scope: MapScope.PRIVATE, expected: false },
      {
        action: AccessTypeEnum.READ,
        scope: MapScope.RESTRICTED,
        expected: false,
      },
      { action: AccessTypeEnum.WRITE, scope: MapScope.PUBLIC, expected: false },
      {
        action: AccessTypeEnum.WRITE,
        scope: MapScope.PRIVATE,
        expected: false,
      },
      {
        action: AccessTypeEnum.WRITE,
        scope: MapScope.RESTRICTED,
        expected: false,
      },
    ],
  },
  {
    userType: 'USER role',
    userId: 'user',
    roles: [Roles.USER],
    cases: [
      { action: AccessTypeEnum.READ, scope: MapScope.PUBLIC, expected: true },
      { action: AccessTypeEnum.READ, scope: MapScope.PRIVATE, expected: false },
      {
        action: AccessTypeEnum.READ,
        scope: MapScope.RESTRICTED,
        expected: false,
      },
      { action: AccessTypeEnum.WRITE, scope: MapScope.PUBLIC, expected: false },
      {
        action: AccessTypeEnum.WRITE,
        scope: MapScope.PRIVATE,
        expected: false,
      },
      {
        action: AccessTypeEnum.WRITE,
        scope: MapScope.RESTRICTED,
        expected: false,
      },
    ],
  },
  {
    userType: 'TECHNICIAN role not owner',
    userId: 'technician',
    roles: [Roles.TECHNICIAN],
    cases: [
      { action: AccessTypeEnum.READ, scope: MapScope.PUBLIC, expected: true },
      { action: AccessTypeEnum.READ, scope: MapScope.PRIVATE, expected: true },
      {
        action: AccessTypeEnum.READ,
        scope: MapScope.RESTRICTED,
        expected: true,
      },
      { action: AccessTypeEnum.WRITE, scope: MapScope.PUBLIC, expected: false },
      {
        action: AccessTypeEnum.WRITE,
        scope: MapScope.PRIVATE,
        expected: false,
      },
      {
        action: AccessTypeEnum.WRITE,
        scope: MapScope.RESTRICTED,
        expected: false,
      },
    ],
  },
  {
    userType: 'TECHNICIAN role owner',
    userId: 'owner',
    roles: [Roles.TECHNICIAN],
    cases: [
      { action: AccessTypeEnum.READ, scope: MapScope.PUBLIC, expected: true },
      { action: AccessTypeEnum.READ, scope: MapScope.PRIVATE, expected: true },
      {
        action: AccessTypeEnum.READ,
        scope: MapScope.RESTRICTED,
        expected: true,
      },
      { action: AccessTypeEnum.WRITE, scope: MapScope.PUBLIC, expected: true },
      { action: AccessTypeEnum.WRITE, scope: MapScope.PRIVATE, expected: true },
      {
        action: AccessTypeEnum.WRITE,
        scope: MapScope.RESTRICTED,
        expected: true,
      },
    ],
  },
  {
    userType: 'Admin role',
    userId: 'admin',
    roles: [Roles.ADMIN],
    cases: [
      { action: AccessTypeEnum.READ, scope: MapScope.PUBLIC, expected: true },
      { action: AccessTypeEnum.READ, scope: MapScope.PRIVATE, expected: true },
      {
        action: AccessTypeEnum.READ,
        scope: MapScope.RESTRICTED,
        expected: true,
      },
      { action: AccessTypeEnum.WRITE, scope: MapScope.PUBLIC, expected: true },
      { action: AccessTypeEnum.WRITE, scope: MapScope.PRIVATE, expected: true },
      {
        action: AccessTypeEnum.WRITE,
        scope: MapScope.RESTRICTED,
        expected: true,
      },
    ],
  },
];

describe('hasAccessToRecord', () => {
  TEST_CASES_BY_USER_TYPE.forEach(({ userType, userId, roles, cases }) => {
    describe(userType, () => {
      it.each(cases)(
        `should return $expected for $action access when map is $scope`,
        ({ action, scope, expected }) => {
          const mapData: MapResponse = { ...TEST_MAP_DATA, scope };

          const result = hasAccessToRecord(action, mapData, userId, roles);

          expect(result).toBe(expected);
        }
      );
    });
  });
});

describe('hasReadAccess', () => {
  TEST_CASES_BY_USER_TYPE.map(({ userType, userId, roles, cases }) => ({
    userType,
    userId,
    roles,
    cases: cases.filter((c) => c.action === AccessTypeEnum.READ),
  })).forEach(({ userType, userId, roles, cases }) => {
    describe(userType, () => {
      it.each(cases)(
        `should return $expected for $action access when map is $scope`,
        ({ action, scope, expected }) => {
          const mapData: MapResponse = { ...TEST_MAP_DATA, scope };

          const result = hasAccessToRecord(action, mapData, userId, roles);

          expect(result).toBe(expected);

          const layerAccess = hasReadAccess(
            [{ owner: 'anyone', scope }],
            userId,
            roles
          );
          expect(layerAccess).toBe(expected);
        }
      );
    });
  });

  it.each([
    { testUser: Roles.ADMIN, userId: 'admin', roles: [Roles.ADMIN], expected: true },
    { testUser: Roles.TECHNICIAN, userId: 'technician', roles: [Roles.TECHNICIAN], expected: true },
    { testUser: Roles.USER, userId: 'user', roles: [Roles.USER], expected: false },
    { testUser: 'Anonymous', userId: null, roles: [], expected: false },
  ])(
    'should return $expected for READ access when no maps and user is $testUser',
    ({ userId, roles, expected }) => {
      const result = hasReadAccess([], userId, roles);
      expect(result).toBe(expected);
    }
  );
});

describe('getUserInfoSummary', () => {
  const mockAccessToken = `mock-token-${Date.now()}`;
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return userId and userRoles when authProvider succeeds', async () => {
    const mockUserInfo = { sub: 'user-123' };
    const mockRoles = [Roles.TECHNICIAN];

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
      roles: mockRoles,
    });

    const result = await getUserInfoSummary(mockAccessToken);

    expect(result).toStrictEqual({
      userId: mockUserInfo.sub,
      userRoles: mockRoles,
    });
    expect(authProvider.getUserInfo).toHaveBeenCalledWith(mockAccessToken);
  });

  it('should return null userId and empty userRoles when authProvider fails', async () => {
    vi.mocked(authProvider.getUserInfo).mockRejectedValue(
      new Error('Auth failed')
    );

    const result = await getUserInfoSummary(mockAccessToken);

    expect(result).toStrictEqual({
      userId: null,
      userRoles: [],
    });
    expect(authProvider.getUserInfo).toHaveBeenCalledWith(mockAccessToken);
  });
});

describe('getUserPermissions', () => {
  it('should flatten structure into permission paths array', async () => {
    const decodedAccessToken = {
      resource_access: {
        test1: {
          roles: ['admin', 'Admin'],
        },
      },
    };

    const result = getUserPermissions(decodedAccessToken);

    expect(result).toEqual([
      'resource_access.test1.roles.admin',
      'resource_access.test1.roles.Admin',
    ]);
  });

  it('should flatten structure with top-level arrays and nested objects', async () => {
    const decodedAccessToken = {
      name: 'Test User',
      aud: ['realm-management', 'account'],
      resource_access: {
        test1: {
          roles: ['admin', 'Admin'],
        },
      },
    };

    const result = getUserPermissions(decodedAccessToken);

    expect(result).toEqual([
      'resource_access.test1.roles.admin',
      'resource_access.test1.roles.Admin',
      'aud.realm-management',
      'aud.account',
    ]);
  });

  it('should include some entries only', async () => {
    const decodedAccessToken = {
      name: 'Test User',
      permissions: {
        test1: {
          roles: ['admin', 'Admin'],
        },
      },
      resource_access: {
        'realm-management': {
          roles: ['view-identity-providers'],
        },
      },
      scope: 'openid profile email',
      groups: ['group1', 'group2'],
      roles: ['role1', 'role2'],
      scp: 'read write',
      app_metadata: {
        key1: 'value1',
        key2: ['value2'],
      },
    };

    const result = getUserPermissions(decodedAccessToken);

    expect(result).toEqual([
      'permissions.test1.roles.admin',
      'permissions.test1.roles.Admin',
      'app_metadata.key1',
      'app_metadata.key2.value2',
      'scope.openid',
      'scope.profile',
      'scope.email',
      'groups.group1',
      'groups.group2',
      'roles.role1',
      'roles.role2',
      'scp.read',
      'scp.write',
    ]);
  });  

  it('Should exclude specific keys', async () => {
    const decodedAccessToken = {
      resource_access: {
        'realm-management': {
          roles: ['view-identity-providers'],
        },
        account: {
          roles: ['manage-account'],
        },
        test1: {
          roles: ['Admin'],
        },
      },
      realm_access: {
        roles: ['user'],
      },
    };
    
    const result = getUserPermissions(decodedAccessToken);

    expect(result).toEqual([
      'resource_access.test1.roles.Admin',
    ]);
  });
});
