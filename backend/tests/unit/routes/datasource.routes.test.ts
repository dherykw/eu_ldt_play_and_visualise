import Fastify, { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import * as controller from '../../../src/controllers/datasource.controller';
import authPlugin from '../../../src/plugins/auth';
import { authProvider } from '../../../src/providers/provider-resolver';
import { datasourceRoutes } from '../../../src/routes/datasource.routes';

vi.mock('../../../src/controllers/datasource.controller', () => {
  return {
    listDataSources: vi.fn((req, res) => {
      console.log('listDataSources mock called');
      return res.send([
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'Test',
          sourceConfiguration: { type: 'EXTERNAL', url: 'https://example.com' },
          securityConfiguration: {
            type: 'EXTERNAL_OAUTH2',
            clientId: 'client123',
            clientSecret: 'secret123',
            authServer: 'https://auth.example.com',
          },
        },
      ]);
    }),
    getDataSourceById: vi.fn((req, res) => {
      console.log(
        'getDataSourceById mock called with id:',
        req.params.dataSourceId
      );
      return res.send({
        id: req.params.dataSourceId,
        name: 'Test',
        sourceConfiguration: { type: 'EXTERNAL', url: 'https://example.com' },
        securityConfiguration: {
          type: 'EXTERNAL_OAUTH2',
          clientId: 'client123',
          clientSecret: 'secret123',
          authServer: 'https://auth.example.com',
        },
      });
    }),
    createDataSource: vi.fn((req, res) => {
      console.log('createDataSource mock called with body:', req.body);
      return res.status(201).send({
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: req.body.name,
        sourceConfiguration: req.body.sourceConfiguration,
        securityConfiguration: req.body.securityConfiguration,
      });
    }),
    deleteDataSource: vi.fn((req, res) => {
      console.log(
        'deleteDataSource mock called with id:',
        req.params.dataSourceId
      );
      return res.code(204).send();
    }),
    getDataSourceByName: vi.fn((req, res) => {
      console.log(
        'getDataSourceByName mock called with name:',
        req.params.name
      );
      const dataSource = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: req.params.name,
        sourceConfiguration: { type: 'EXTERNAL', url: 'https://example.com' },
        securityConfiguration: {
          type: 'EXTERNAL_OAUTH2',
          clientId: 'client123',
          clientSecret: 'secret123',
          authServer: 'https://auth.example.com',
        },
      };
      return res.status(200).send([dataSource]);
    }),
    updateDataSource: vi.fn((req, res) => {
      console.log(
        'updateDataSource mock called with id:',
        req.params.dataSourceId,
        'and body:',
        req.body
      );
      if (!req.params.dataSourceId) {
        return res.status(400).send({ error: 'dataSourceId is required' });
      }
      const updated = {
        id: req.params.dataSourceId,
        name: req.body.name || 'Test',
        sourceConfiguration: req.body.sourceConfiguration || {
          type: 'EXTERNAL',
          url: 'https://example.com',
        },
        securityConfiguration: req.body.securityConfiguration || {
          type: 'EXTERNAL_OAUTH2',
          clientId: 'client123',
          clientSecret: 'secret123',
          authServer: 'https://auth.example.com',
        },
      };
      return res.status(200).send(updated);
    }),
  };
});

function buildTestApp(roles: string[]) {
  const app = Fastify();
  process.env.JWT_SECRET = 'test-secret';

  vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({ roles });
  app.register(authPlugin);
  app.register(datasourceRoutes);

  return app;
}

describe('datasourceRoutes', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['Admin'],
    });

    app = buildTestApp(['Admin']);
    console.log('antes ready');
    await app.ready();
    console.log('despues ready');
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /dataSources should return list', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/dataSources',
      headers: {
        authorization: 'Bearer fake-token',
      },
    });
    console.log('GET /dataSources response:', res.statusCode, res.body);
    expect(res.statusCode).toBe(200);
    expect(controller.listDataSources).toHaveBeenCalledOnce();
    const body = JSON.parse(res.body);
    expect(body).toBeInstanceOf(Array);
    expect(body[0]).toMatchObject({
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Test',
      sourceConfiguration: { type: 'EXTERNAL', url: 'https://example.com' },
      securityConfiguration: {
        type: 'EXTERNAL_OAUTH2',
        clientId: 'client123',
        clientSecret: 'secret123',
      },
    });
  });

  it('GET /dataSources/:id should return one', async () => {
    const dataSourceId = '123e4567-e89b-12d3-a456-426614174000';
    const res = await app.inject({
      method: 'GET',
      url: `/dataSources/${dataSourceId}`,
      headers: {
        authorization: 'Bearer fake-token',
      },
    });
    console.log('GET /dataSources/:id response:', res.statusCode, res.body);
    expect(res.statusCode).toBe(200);
    expect(controller.getDataSourceById).toHaveBeenCalledOnce();
    const body = JSON.parse(res.body);
    expect(body).toMatchObject({
      id: dataSourceId,
      name: 'Test',
      sourceConfiguration: { type: 'EXTERNAL', url: 'https://example.com' },
      securityConfiguration: {
        type: 'EXTERNAL_OAUTH2',
        clientId: 'client123',
        clientSecret: 'secret123',
      },
    });
  });

  it('POST /dataSources should create', async () => {
    const payload = {
      name: 'source',
      sourceConfiguration: {
        type: 'EXTERNAL',
        url: 'https://example.com',
      },
      securityConfiguration: {
        type: 'EXTERNAL_OAUTH2',
        clientId: 'client123',
        clientSecret: 'secret123',
        authServer: 'https://auth.example.com',
      },
    };
    const res = await app.inject({
      method: 'POST',
      url: '/dataSources',
      headers: {
        authorization: 'Bearer fake-token',
      },
      payload,
    });
    console.log('POST /dataSources response:', res.statusCode, res.body);
    expect(res.statusCode).toBe(201);
    expect(controller.createDataSource).toHaveBeenCalledOnce();
    const body = JSON.parse(res.body);
    expect(body).toMatchObject({
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'source',
      sourceConfiguration: payload.sourceConfiguration,
      securityConfiguration: payload.securityConfiguration,
    });
  });

  it('DELETE /dataSources/:id should delete', async () => {
    const dataSourceId = '123e4567-e89b-12d3-a456-426614174000';
    const res = await app.inject({
      method: 'DELETE',
      url: `/dataSources/${dataSourceId}`,
      headers: {
        authorization: 'Bearer fake-token',
      },
    });
    console.log('DELETE /dataSources/:id response:', res.statusCode, res.body);
    expect(res.statusCode).toBe(204);
    expect(controller.deleteDataSource).toHaveBeenCalledOnce();
  });

  it('GET /dataSources/name/:name should return one', async () => {
    const dataSourceName = 'TestName';
    const res = await app.inject({
      method: 'GET',
      url: `/dataSources/name/${dataSourceName}`,
      headers: {
        authorization: 'Bearer fake-token',
      },
    });
    console.log(
      'GET /dataSources/name/:name response:',
      res.statusCode,
      res.body
    );
    if (res.statusCode !== 200) {
      console.error('Error response body:', res.body);
    }
    expect(res.statusCode).toBe(200);
    expect(controller.getDataSourceByName).toHaveBeenCalledOnce();
    const body = JSON.parse(res.body);
    expect(body).toEqual([
      {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: dataSourceName,
        sourceConfiguration: { type: 'EXTERNAL', url: 'https://example.com' },
        securityConfiguration: {
          type: 'EXTERNAL_OAUTH2',
          clientId: 'client123',
          clientSecret: 'secret123',
          authServer: 'https://auth.example.com',
        },
      },
    ]);
  });

  it('PUT /dataSources/:id should update', async () => {
    const dataSourceId = '123e4567-e89b-12d3-a456-426614174000';
    const payload = {
      name: 'UpdatedSource',
      sourceConfiguration: {
        type: 'EXTERNAL',
        url: 'https://updated.example.com',
      },
      securityConfiguration: {
        type: 'EXTERNAL_OAUTH2',
        clientId: 'newClient123',
        clientSecret: 'newSecret123',
        authServer: 'https://newauth.example.com',
      },
    };
    const res = await app.inject({
      method: 'PUT',
      url: `/dataSources/${dataSourceId}`,
      headers: {
        authorization: 'Bearer fake-token',
      },
      payload,
    });
    console.log('PUT /dataSources/:id response:', res.statusCode, res.body);
    expect(res.statusCode).toBe(200);
    expect(controller.updateDataSource).toHaveBeenCalledOnce();
    const body = JSON.parse(res.body);
    expect(body).toMatchObject({
      id: dataSourceId,
      name: 'UpdatedSource',
      sourceConfiguration: {
        type: 'EXTERNAL',
        url: 'https://updated.example.com',
      },
      securityConfiguration: {
        type: 'EXTERNAL_OAUTH2',
        clientId: 'newClient123',
        clientSecret: 'newSecret123',
        authServer: 'https://newauth.example.com',
      },
    });
  });
});

describe('datasourceRoutes (unauthorized)', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    vi.spyOn(authProvider, 'getUserInfo').mockResolvedValue({
      roles: ['User'],
    });

    const mocked = vi.mocked(controller);
    mocked.listDataSources.mockClear();
    mocked.getDataSourceById.mockClear();
    mocked.createDataSource.mockClear();
    mocked.deleteDataSource.mockClear();
    mocked.getDataSourceByName.mockClear();
    mocked.updateDataSource.mockClear();

    app = buildTestApp(['User']);
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /dataSources should return 403', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/dataSources',
      headers: { authorization: 'Bearer fake-token' },
    });

    expect(res.statusCode).toBe(403);
    expect(res.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });

    expect(controller.listDataSources).not.toHaveBeenCalled();
  });

  it('GET /dataSources/:id should return 403', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/dataSources/123e4567-e89b-12d3-a456-426614174000',
      headers: { authorization: 'Bearer fake-token' },
    });

    expect(res.statusCode).toBe(403);
    expect(res.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });

    expect(controller.getDataSourceById).not.toHaveBeenCalled();
  });

  it('POST /dataSources should return 403', async () => {
    const payload = {
      name: 'source',
      sourceConfiguration: {
        type: 'EXTERNAL',
        url: 'https://example.com',
      },
      securityConfiguration: {
        type: 'EXTERNAL_OAUTH2',
        clientId: 'client123',
        clientSecret: 'secret123',
        authServer: 'https://auth.example.com',
      },
    };

    const res = await app.inject({
      method: 'POST',
      url: '/dataSources',
      headers: { authorization: 'Bearer fake-token' },
      payload,
    });

    expect(res.statusCode).toBe(403);
    expect(res.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });

    expect(controller.createDataSource).not.toHaveBeenCalled();
  });

  it('DELETE /dataSources/:id should return 403', async () => {
    const res = await app.inject({
      method: 'DELETE',
      url: '/dataSources/123e4567-e89b-12d3-a456-426614174000',
      headers: { authorization: 'Bearer fake-token' },
    });

    expect(res.statusCode).toBe(403);
    expect(res.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });

    expect(controller.deleteDataSource).not.toHaveBeenCalled();
  });

  it('GET /dataSources/name/:name should return 403', async () => {
    const dataSourceName = 'TestName';
    const res = await app.inject({
      method: 'GET',
      url: `/dataSources/name/${dataSourceName}`,
      headers: { authorization: 'Bearer fake-token' },
    });

    expect(res.statusCode).toBe(403);
    expect(res.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });

    expect(controller.getDataSourceByName).not.toHaveBeenCalled();
  });

  it('PUT /dataSources/:id should return 403', async () => {
    const dataSourceId = '123e4567-e89b-12d3-a456-426614174000';
    const payload = {
      name: 'UpdatedSource',
      sourceConfiguration: {
        type: 'EXTERNAL',
        url: 'https://updated.example.com',
      },
      securityConfiguration: {
        type: 'EXTERNAL_OAUTH2',
        clientId: 'newClient123',
        clientSecret: 'newSecret123',
        authServer: 'https://newauth.example.com',
      },
    };
    const res = await app.inject({
      method: 'PUT',
      url: `/dataSources/${dataSourceId}`,
      headers: { authorization: 'Bearer fake-token' },
      payload,
    });

    expect(res.statusCode).toBe(403);
    expect(res.json()).toEqual({
      error: 'Forbidden: insufficient permissions',
    });

    expect(controller.updateDataSource).not.toHaveBeenCalled();
  });
});
