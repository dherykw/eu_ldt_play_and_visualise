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
  getReadWriteAccess,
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
    reports: true,
  },
};

const USER_PERMISSIONS = [
  'groups.TestGroup',
];

const TEST_CASES_BY_USER_TYPE = [
  {
    userType: 'Anonymous user',
    userId: null,
    roles: [],
    permissions: [],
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
    permissions: USER_PERMISSIONS,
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
    userType: 'TECHNICIAN role not owner nor permissions',
    userId: 'technician',
    roles: [Roles.TECHNICIAN],
    permissions: [
      ...USER_PERMISSIONS,
      `resource_access.tool1.roles.${Roles.TECHNICIAN}`,
    ],
    cases: [
      { action: AccessTypeEnum.READ, scope: MapScope.PUBLIC, expected: true },
      { action: AccessTypeEnum.READ, scope: MapScope.PRIVATE, expected: true },
      {
        action: AccessTypeEnum.READ,
        scope: MapScope.RESTRICTED,
        restricted_read: ['anything'],
        restricted_write: ['anything'],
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
        restricted_read: ['anything'],
        restricted_write: ['anything'],
        expected: false,
      },
    ],
  },
  {
    userType: 'TECHNICIAN role not owner but has permissions',
    userId: 'technician',
    roles: [Roles.TECHNICIAN],
    permissions: [
      ...USER_PERMISSIONS,
      `resource_access.tool1.roles.${Roles.TECHNICIAN}`,
    ],
    cases: [
      { action: AccessTypeEnum.READ, scope: MapScope.PUBLIC, expected: true },
      { action: AccessTypeEnum.READ, scope: MapScope.PRIVATE, expected: true },
      {
        action: AccessTypeEnum.READ,
        scope: MapScope.RESTRICTED,
        restricted_read: ['anything'],
        restricted_write: ['anything'],
        expected: false,
      },
      {
        action: AccessTypeEnum.READ,
        scope: MapScope.RESTRICTED,
        restricted_read: [
          'anything',
          `resource_access.tool1.roles.${Roles.TECHNICIAN}`,
        ],
        restricted_write: ['anything'],
        expected: true,
      },
      {
        action: AccessTypeEnum.READ,
        scope: MapScope.RESTRICTED,
        restricted_read: [],
        restricted_write: [`resource_access.tool1.roles.${Roles.TECHNICIAN}`],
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
        restricted_read: ['anything'],
        restricted_write: ['anything'],
        expected: false,
      },
      {
        action: AccessTypeEnum.WRITE,
        scope: MapScope.RESTRICTED,
        restricted_read: [`resource_access.tool1.roles.${Roles.TECHNICIAN}`],
        restricted_write: ['anything'],
        expected: false,
      },
      {
        action: AccessTypeEnum.WRITE,
        scope: MapScope.RESTRICTED,
        restricted_read: ['anything'],
        restricted_write: [`resource_access.tool1.roles.${Roles.TECHNICIAN}`],
        expected: true,
      },
    ],
  },
  {
    userType: 'TECHNICIAN role owner',
    userId: 'owner',
    roles: [Roles.TECHNICIAN],
    permissions: [
      ...USER_PERMISSIONS,
      `resource_access.tool1.roles.${Roles.TECHNICIAN}`,
    ],
    cases: [
      { action: AccessTypeEnum.READ, scope: MapScope.PUBLIC, expected: true },
      { action: AccessTypeEnum.READ, scope: MapScope.PRIVATE, expected: true },
      {
        action: AccessTypeEnum.READ,
        scope: MapScope.RESTRICTED,
        restricted_read: ['anything'],
        restricted_write: ['anything'],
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
    permissions: [
      ...USER_PERMISSIONS,
      `resource_access.tool1.roles.${Roles.ADMIN}`,
    ],
    cases: [
      { action: AccessTypeEnum.READ, scope: MapScope.PUBLIC, expected: true },
      { action: AccessTypeEnum.READ, scope: MapScope.PRIVATE, expected: true },
      {
        action: AccessTypeEnum.READ,
        scope: MapScope.RESTRICTED,
        restricted_read: ['anything'],
        restricted_write: ['anything'],
        expected: true,
      },
      { action: AccessTypeEnum.WRITE, scope: MapScope.PUBLIC, expected: true },
      { action: AccessTypeEnum.WRITE, scope: MapScope.PRIVATE, expected: true },
      {
        action: AccessTypeEnum.WRITE,
        scope: MapScope.RESTRICTED,
        restricted_read: ['anything'],
        restricted_write: ['anything'],
        expected: true,
      },
    ],
  },
];

describe('hasAccessToRecord', () => {
  TEST_CASES_BY_USER_TYPE.forEach(
    ({ userType, userId, roles, permissions, cases }) => {
      describe(userType, () => {
        cases.forEach(
          ({
            action,
            scope,
            restricted_read,
            restricted_write,
            expected,
          }: any) => {
            const restrictedInfo =
              scope === MapScope.RESTRICTED &&
              (restricted_read || restricted_write)
                ? ` (restricted_read: ${restricted_read}, restricted_write: ${restricted_write})`
                : '';

            it(`should return ${expected} for ${action} access when map is ${scope}${restrictedInfo}`, () => {
              const mapData: MapResponse = {
                ...TEST_MAP_DATA,
                scope,
                restricted_read,
                restricted_write,
              };

              const result = hasAccessToRecord(action, mapData, {
                id: userId,
                roles,
                permissions,
              });

              expect(result).toBe(expected);
            });
          }
        );
      });
    }
  );
});

describe('hasReadAccess', () => {
  TEST_CASES_BY_USER_TYPE.map(
    ({ userType, userId, roles, permissions, cases }) => ({
      userType,
      userId,
      roles,
      permissions,
      cases: cases.filter((c) => c.action === AccessTypeEnum.READ),
    })
  ).forEach(({ userType, userId, roles, permissions, cases }) => {
    describe(userType, () => {
      cases.forEach(
        ({
          action,
          scope,
          restricted_read,
          restricted_write,
          expected,
        }: any) => {
          const restrictedInfo =
            scope === MapScope.RESTRICTED &&
            (restricted_read || restricted_write)
              ? ` (restricted_read: ${JSON.stringify(restricted_read ?? [])}, restricted_write: ${JSON.stringify(restricted_write ?? [])})`
              : '';

          it(`should return ${expected} for ${action} access when map is ${scope}${restrictedInfo}`, () => {
            const mapData: MapResponse = {
              ...TEST_MAP_DATA,
              scope,
              restricted_read,
              restricted_write,
            };

            const result = hasAccessToRecord(action, mapData, {
              id: userId,
              roles,
              permissions,
            });

            expect(result).toBe(expected);

            const layerAccess = hasReadAccess(
              [
                {
                  owner: mapData.owner,
                  scope,
                  restricted_read,
                  restricted_write,
                },
              ],
              userId,
              roles,
              permissions
            );
            expect(layerAccess).toBe(expected);
          });
        }
      );
    });
  });

  it.each([
    {
      testUser: Roles.ADMIN,
      userId: 'admin',
      roles: [Roles.ADMIN],
      expected: true,
    },
    {
      testUser: Roles.TECHNICIAN,
      userId: 'technician',
      roles: [Roles.TECHNICIAN],
      expected: true,
    },
    {
      testUser: Roles.USER,
      userId: 'user',
      roles: [Roles.USER],
      expected: false,
    },
    { testUser: 'Anonymous', userId: null, roles: [], expected: false },
  ])(
    'should return $expected for READ access when no maps and user is $testUser',
    ({ userId, roles, expected }) => {
      const result = hasReadAccess([], userId, roles, []);
      expect(result).toBe(expected);
    }
  );
});

describe('getUserInfoSummary', () => {
  const mockAccessToken = `mock-token-${Date.now()}`;
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return userId, userRoles and permissions for valid token', async () => {
    const mockUserInfo = {
      sub: 'user-123',
      resource_access: {
        tool1: {
          roles: ['User'],
        },
      },
      groups: ['Tool2'],
    };
    const mockRoles = [Roles.TECHNICIAN];

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
      roles: mockRoles,
    });

    const result = await getUserInfoSummary(mockAccessToken);

    expect(result).toStrictEqual({
      userId: mockUserInfo.sub,
      userRoles: mockRoles,
      permissions: ['resource_access.tool1.roles.User', 'groups.Tool2'],
    });
    expect(authProvider.getUserInfo).toHaveBeenCalledWith(mockAccessToken);
  });

  it('should return null userId when token is invalid', async () => {
    vi.mocked(authProvider.getUserInfo).mockRejectedValue(
      new Error('Auth failed')
    );

    const result = await getUserInfoSummary(mockAccessToken);

    expect(result).toStrictEqual({
      userId: null,
      userRoles: [],
      permissions: [],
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

    expect(result).toEqual(['resource_access.test1.roles.Admin']);
  });

  it('should handle top-level string values without splitting by space', async () => {
    const decodedAccessToken = {
      aud: 'single-audience',
      permissions: 'read:all',
      resource_access: {
        test1: {
          roles: ['Admin'],
        },
      },
    };

    const result = getUserPermissions(decodedAccessToken);

    expect(result).toEqual([
      'resource_access.test1.roles.Admin',
      'aud.single-audience',
      'permissions.read:all',
    ]);
  });
});

describe('getReadWriteAccess', () => {
  it('should return hasReadAccess true and hasWriteAccess false for PUBLIC scope', () => {
    const result = getReadWriteAccess(
      { owner: 'owner-123', scope: MapScope.PUBLIC },
      'user-456',
      [Roles.USER],
      USER_PERMISSIONS
    );

    expect(result).toEqual({
      hasReadAccess: true,
      hasWriteAccess: false,
    });
  });

  it('should return hasReadAccess true and hasWriteAccess true for RESTRICTED scope with write permissions', () => {
    const result = getReadWriteAccess(
      {
        owner: 'owner-123',
        scope: MapScope.RESTRICTED,
        restricted_write: USER_PERMISSIONS,
      },
      'user-456',
      [Roles.TECHNICIAN],
      USER_PERMISSIONS
    );

    expect(result).toEqual({
      hasReadAccess: true,
      hasWriteAccess: true,
    });
  });

  it('should return hasReadAccess false and hasWriteAccess false for PRIVATE scope non-owner', () => {
    const result = getReadWriteAccess(
      { owner: 'owner-123', scope: MapScope.PRIVATE },
      'user-456',
      [Roles.USER],
      USER_PERMISSIONS
    );

    expect(result).toEqual({
      hasReadAccess: false,
      hasWriteAccess: false,
    });
  });

  it('should grant read and write access when technician has only write permissions on RESTRICTED scope', () => {
    const result = getReadWriteAccess(
      {
        owner: 'owner-123',
        scope: MapScope.RESTRICTED,
        restricted_read: ['other.permission'],
        restricted_write: USER_PERMISSIONS,
      },
      'user-456',
      [Roles.TECHNICIAN],
      USER_PERMISSIONS
    );

    expect(result).toEqual({
      hasReadAccess: true,
      hasWriteAccess: true,
    });
  });

  it('should grant read access only when USER has only write permissions on RESTRICTED scope', () => {
    const result = getReadWriteAccess(
      {
        owner: 'owner-123',
        scope: MapScope.RESTRICTED,
        restricted_read: ['other.permission'],
        restricted_write: USER_PERMISSIONS,
      },
      'user-456',
      [Roles.USER],
      USER_PERMISSIONS
    );

    expect(result).toEqual({
      hasReadAccess: true,
      hasWriteAccess: false,
    });
  });  

  it('should grant read access only when USER has only write permissions and empty restricted_read on RESTRICTED scope', () => {
    const result = getReadWriteAccess(
      {
        owner: 'owner-123',
        scope: MapScope.RESTRICTED,
        restricted_read: [],
        restricted_write: USER_PERMISSIONS,
      },
      'user-456',
      [Roles.USER],
      USER_PERMISSIONS
    );

    expect(result).toEqual({
      hasReadAccess: true,
      hasWriteAccess: false,
    });
  });    
});
