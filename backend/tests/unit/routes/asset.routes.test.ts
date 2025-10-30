// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import Fastify from 'fastify';
import { vi, describe, expect, beforeAll, it } from 'vitest';
import { assetsRoutes } from '../../../src/routes/asset.routes';
import * as controller from '../../../src/controllers/asset.controller';

describe('municipalityRoutes', () => {
  let server: ReturnType<typeof Fastify>;

  vi.mock('../../../src/controllers/asset.controller', () => {
    return {
      listAssets: vi.fn((req, res) => {
        return res.send([
          {
            id: '123e4567-e89b-12d3-a456-426614174000',
            name: 'Test',
            type: 'Municipality',
            owner: '123e4567-e89b-12d3-a456-426614174020',
            created_at: '2025-06-17T10:00:00Z',
            last_modified: '2025-06-17T12:00:00Z',
            deleted: false,
          },
          {
            id: '123e4567-e89b-12d3-a456-426614174500',
            name: 'Test',
            type: 'Municipality',
            owner: '123e4567-e89b-12d3-a456-426614174020',
            created_at: '2025-06-16T10:00:00Z',
            last_modified: '2025-06-16T12:00:00Z',
            deleted: false,
          },
        ]);
      }),
      getAssetById: vi.fn((req, res) => {
        return res.send({
          id: req.params.id,
          name: 'Test',
          type: 'Municipality',
          owner: '123e4567-e89b-12d3-a456-426614174020',
          created_at: '2025-06-17T10:00:00Z',
          last_modified: '2025-06-17T10:00:00Z',
          deleted: false,
          lineage: [
            {
              timestap: '2025-06-16T10:00:00Z',
              asset_id: '123e4567-e89b-12d3-a456-426614174500',
              relation: 'PARENT',
            },
          ],
          changes: [
            {
              timestap: '2025-06-17T10:00:00Z',
              user_id: '123e4567-e89b-12d3-a456-426614174020',
              action: 'CREATE',
              fields: ['Test2', 'Datasource'],
            },
          ],
        });
      }),
    };
  });

  beforeAll(async () => {
    server = Fastify();

    await assetsRoutes(server);

    await server.ready();
  });

  it('GET /assets should return list', async () => {
    const res = await server.inject({
      method: 'GET',
      url: '/assets',
    });
    expect(res.statusCode).toBe(200);
    expect(controller.listAssets).toHaveBeenCalledOnce();
    const body = JSON.parse(res.body);
    expect(body).toBeInstanceOf(Array);
    expect(body[0]).toMatchObject({
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Test',
      type: 'Municipality',
      owner: '123e4567-e89b-12d3-a456-426614174020',
      created_at: '2025-06-17T10:00:00Z',
      last_modified: '2025-06-17T12:00:00Z',
      deleted: false,
    });
  });

  it('GET /assets/:id should return one', async () => {
    const id = '123e4567-e89b-12d3-a456-426614174000';
    const res = await server.inject({
      method: 'GET',
      url: `/assets/${id}`,
    });
    expect(res.statusCode).toBe(200);
    expect(controller.getAssetById).toHaveBeenCalledOnce();
    const body = JSON.parse(res.body);
    expect(body).toMatchObject({
      id,
      name: 'Test',
      type: 'Municipality',
      owner: '123e4567-e89b-12d3-a456-426614174020',
      created_at: '2025-06-17T10:00:00Z',
      last_modified: '2025-06-17T10:00:00Z',
      deleted: false,
      lineage: [
        {
          timestap: '2025-06-16T10:00:00Z',
          asset_id: '123e4567-e89b-12d3-a456-426614174500',
          relation: 'PARENT',
        },
      ],
      changes: [
        {
          timestap: '2025-06-17T10:00:00Z',
          user_id: '123e4567-e89b-12d3-a456-426614174020',
          action: 'CREATE',
          fields: ['Test2', 'Datasource'],
        },
      ],
    });
  });
});
