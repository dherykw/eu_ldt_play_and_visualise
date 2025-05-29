import Fastify from 'fastify';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import * as controller from '../../../src/controllers/datasource.controller';
import { datasourceRoutes } from '../../../src/routes/datasource.routes';

// Mock the controller functions to match schema expectations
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
  };
});

describe('datasourceRoutes', () => {
  const app = Fastify();

  beforeAll(async () => {
    await app.register(datasourceRoutes);
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /dataSources should return list', async () => {
    const res = await app.inject({ method: 'GET', url: '/dataSources' });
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
      payload,
    });
    console.log('POST /dataSources response:', res.statusCode, res.body);
    expect(res.statusCode).toBe(201); // Schema specifies 201 for creation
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
    });
    console.log('DELETE /dataSources/:id response:', res.statusCode, res.body);
    expect(res.statusCode).toBe(204);
    expect(controller.deleteDataSource).toHaveBeenCalledOnce();
  });
});
