// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import Fastify, { FastifyInstance } from 'fastify';
import { vi, describe, expect, it, beforeEach } from 'vitest';
import { assetsRoutes } from '../../../src/routes/asset.routes';
import * as controller from '../../../src/controllers/asset.controller';
import { Roles } from '../../../src/types/roles.enum';
import authPlugin from '../../../src/plugins/auth';
import { authProvider } from '../../../src/providers/provider-resolver';

interface FastifyInstanceWithAuth extends FastifyInstance {
  authorizeRoles: (roles: Roles[]) => any;
}

const FAKE_BEARER_TOKEN = `Bearer fake-jwt-token-${Date.now()}`;
const TEST_ASSET_ID = '123e4567-e89b-12d3-a456-426614174000';
const TEST_PARENT_ASSET_ID = '123e4567-e89b-12d3-a456-426614174500';
const TEST_OWNER_ID = '123e4567-e89b-12d3-a456-426614174020';
const ASSETS_URL = '/assets';
const ASSET_BY_ID_URL = `/assets/${TEST_ASSET_ID}`;

const createMockAsset = (overrides: any = {}) => ({
  name: 'Test',
  type: 'Municipality',
  owner: TEST_OWNER_ID,
  deleted: false,
  ...overrides,
});

const mockAssetsList = [
  createMockAsset({
    id: TEST_ASSET_ID,
    created_at: '2025-06-17T10:00:00Z',
    last_modified: '2025-06-17T12:00:00Z',
  }),
  createMockAsset({
    id: TEST_PARENT_ASSET_ID,
    created_at: '2025-06-16T10:00:00Z',
    last_modified: '2025-06-16T12:00:00Z',
  }),
];

const mockAssetDetail = createMockAsset({
  id: TEST_ASSET_ID,
  created_at: '2025-06-17T10:00:00Z',
  last_modified: '2025-06-17T10:00:00Z',
  lineage: [
    {
      timestap: '2025-06-16T10:00:00Z',
      asset_id: TEST_PARENT_ASSET_ID,
      relation: 'PARENT',
    },
  ],
  changes: [
    {
      timestap: '2025-06-17T10:00:00Z',
      user_id: TEST_OWNER_ID,
      action: 'CREATE',
      fields: ['Test2', 'Datasource'],
    },
  ],
});

describe('assetsRoutes', () => {
  let server: ReturnType<typeof Fastify>;

  const makeRequest = (url: string) =>
    server.inject({
      method: 'GET',
      url,
      headers: { authorization: FAKE_BEARER_TOKEN },
    });

  const expectAccessAllowed = async (url: string, controllerSpy: any) => {
    const res = await makeRequest(url);
    expect(res.statusCode).toBe(200);
    expect(controllerSpy).toHaveBeenCalled();
    return res;
  };

  const setUserRoles = (roles: string[]) => {
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({ roles });
  };

  const parseBody = (res: any) => JSON.parse(res.body);

  beforeEach(async () => {
    server = Fastify();
    vi.spyOn(controller, 'listAssets').mockImplementation(
      async (req, reply) => {
        reply.send(mockAssetsList);
      }
    );

    vi.spyOn(controller, 'getAssetById').mockImplementation(
      async (req, reply) => {
        reply.send({ ...mockAssetDetail, id: req.params.id });
      }
    );

    await server.register(authPlugin);
    await assetsRoutes(server);
    await server.ready();
  });

  describe('Admin role', () => {
    beforeEach(() => setUserRoles([Roles.ADMIN]));

    it('GET /assets allows access and returns list', async () => {
      const res = await expectAccessAllowed(ASSETS_URL, controller.listAssets);
      const body = parseBody(res);
      expect(body).toBeInstanceOf(Array);
      expect(body[0]).toMatchObject(mockAssetsList[0]);
    });

    it('GET /assets/:id allows access and returns asset', async () => {
      const res = await expectAccessAllowed(
        ASSET_BY_ID_URL,
        controller.getAssetById
      );
      const body = parseBody(res);
      expect(body).toMatchObject(mockAssetDetail);
    });
  });

  describe('Technician role', () => {
    beforeEach(() => setUserRoles([Roles.TECHNICIAN]));

    it('GET /assets allows access and returns list', async () => {
      const res = await expectAccessAllowed(ASSETS_URL, controller.listAssets);
      const body = parseBody(res);
      expect(body).toBeInstanceOf(Array);
      expect(body[0]).toMatchObject(mockAssetsList[0]);
    });

    it('GET /assets/:id allows access and returns asset', async () => {
      const res = await expectAccessAllowed(
        ASSET_BY_ID_URL,
        controller.getAssetById
      );
      const body = parseBody(res);
      expect(body).toMatchObject(mockAssetDetail);
    });
  });

  describe('User role', () => {
    beforeEach(() => setUserRoles([Roles.USER]));

    it('GET /assets denies access', async () => {
      const res = await makeRequest(ASSETS_URL);
      expect(res.statusCode).toBe(403);
    });

    it('GET /assets/:id denies access', async () => {
      const res = await makeRequest(ASSET_BY_ID_URL);
      expect(res.statusCode).toBe(403);
    });
  });

  describe('No roles', () => {
    beforeEach(() => setUserRoles([]));

    it('GET /assets denies access', async () => {
      const res = await makeRequest(ASSETS_URL);
      expect(res.statusCode).toBe(403);
    });

    it('GET /assets/:id denies access', async () => {
      const res = await makeRequest(ASSET_BY_ID_URL);
      expect(res.statusCode).toBe(403);
    });
  });
});

describe('assetsRoutes - Route Registration', () => {
  it('should register all asset routes with correct configurations', async () => {
    const mockGet = vi.fn();
    const mockAuthorizeRoles = vi.fn().mockReturnValue(() => {});

    const mockServer = {
      get: mockGet,
      authorizeRoles: mockAuthorizeRoles,
    } as unknown as FastifyInstanceWithAuth;

    await assetsRoutes(mockServer);

    const verifyRouteConfig = (
      callIndex: number,
      path: string,
      handler: any
    ) => {
      const call = mockGet.mock.calls[callIndex];
      expect(call[0]).toBe(path);
      expect(call[1]).toHaveProperty('preValidation');
      expect(call[1].preValidation).toHaveLength(1);
      expect(call[1]).toHaveProperty('schema');
      expect(call[2]).toBe(handler);
    };

    expect(mockGet).toHaveBeenCalledTimes(2);
    verifyRouteConfig(0, '/assets', controller.listAssets);
    verifyRouteConfig(1, '/assets/:id', controller.getAssetById);

    expect(mockAuthorizeRoles).toHaveBeenCalledTimes(2);
    expect(mockAuthorizeRoles).toHaveBeenCalledWith([
      Roles.ADMIN,
      Roles.TECHNICIAN,
    ]);
  });
});
