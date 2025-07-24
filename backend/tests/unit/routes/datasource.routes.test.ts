import Fastify from 'fastify';
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vitest';
import * as controller from '../../../src/controllers/datasource.controller';
import authPlugin from '../../../src/plugins/auth';
import { authProvider } from '../../../src/providers/provider-resolver';
import { datasourceRoutes } from '../../../src/routes/datasource.routes';
import { INVALID_TOKEN_MOCK } from '../../constants';

describe('datasourceRoutes', () => {
  let server: ReturnType<typeof Fastify>;

  const mockDataSourceResponse = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    name: 'Mock Data Source',
    sourceConfiguration: {
      type: 'EU_LDT_DATA_PLATFORM',
      url: 'https://example.com/api',
    },
    securityConfiguration: {
      type: 'EU_LDT_IDENTITY_MANAGEMENT',
      authServer: 'https://auth.example.com',
      clientId: 'mock-client-id',
      clientSecret: 'mock-client-secret',
    },
    municipalities: [],
    dataLayers: [],
  };

  beforeEach(async () => {
    vi.spyOn(controller, 'getDataSourceById').mockImplementation(
      async (req, reply) => {
        reply.send(mockDataSourceResponse);
      }
    );

    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['Admin'],
      userInfo: { sub: 'user-123' },
    });

    server = Fastify();
    await server.register(authPlugin);
    await datasourceRoutes(server);
    await server.ready();
  });

  afterEach(() => {
    // Restore the default mock after each test
    vi.mocked(controller.getDataSourceById).mockReset();
    vi.mocked(controller.getDataSourceById).mockImplementation(
      async (req, reply) => {
        reply.send(mockDataSourceResponse);
      }
    );
  });

  afterAll(() => {
    vi.clearAllMocks();
  });

  test('GET /dataSources/:dataSourceId calls getDataSourceById controller', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/dataSources/123e4567-e89b-12d3-a456-426614174000',
      headers: {
        authorization: 'Bearer fake-token',
      },
      cookies: {
        access_token: INVALID_TOKEN_MOCK,
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual(mockDataSourceResponse);
    expect(controller.getDataSourceById).toHaveBeenCalled();
  });

  test('GET /dataSources/:dataSourceId denies access if user does not have required role', async () => {
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValueOnce({
      roles: ['User'],
      userInfo: { sub: 'user-123' },
    });

    const response = await server.inject({
      method: 'GET',
      url: '/dataSources/123e4567-e89b-12d3-a456-426614174000',
      headers: {
        authorization: 'Bearer fake-token',
      },
      cookies: {
        access_token: INVALID_TOKEN_MOCK,
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });
    expect(controller.getDataSourceById).not.toHaveBeenCalled();
  });

  test('GET /dataSources/:dataSourceId returns technician response for technician role', async () => {
    const mockTechnicianResponse = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Mock Data Source',
    };

    vi.mocked(controller.getDataSourceById).mockReset();
    vi.mocked(controller.getDataSourceById).mockImplementation(
      async (req, reply) => {
        reply.send(mockTechnicianResponse);
      }
    );

    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValueOnce({
      roles: ['Technician'],
      userInfo: { sub: 'user-123' },
    });

    const response = await server.inject({
      method: 'GET',
      url: '/dataSources/123e4567-e89b-12d3-a456-426614174000',
      headers: {
        authorization: 'Bearer fake-token',
      },
      cookies: {
        access_token: INVALID_TOKEN_MOCK,
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual(mockTechnicianResponse);
    expect(controller.getDataSourceById).toHaveBeenCalled();
  });
});
