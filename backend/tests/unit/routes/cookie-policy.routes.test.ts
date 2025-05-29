import Fastify from 'fastify';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import * as controller from '../../../src/controllers/cookies-policy.controller';
import { CookiesPolicyRoutes } from '../../../src/routes/cookies-policy.routes';

vi.mock('../../../src/controllers/cookies-policy.controller', () => {
  return {
    CookiesPolicyController: {
      createUserCookiesPolicy: vi.fn((req, reply) => {
        return reply.send({
          message: 'Cookie policies created successfully',
          data: req.body,
        });
      }),
      getUserCookiesPolicy: vi.fn((req, reply) => {
        return reply.send({
          message: 'Cookie policy retrieved',
          data: {
            id: 'cookie-123',
            user_id: req.params.userId,
            cookie_id: 'cookie-abc',
            acceptance_datetime: new Date().toISOString(),
          },
        });
      }),
    },
  };
});

describe('CookiesPolicyRoutes', () => {
  const app = Fastify();

  beforeAll(async () => {
    await app.register(CookiesPolicyRoutes);
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /users/cookiePolicy should create cookie policies', async () => {
    const payload = [
      {
        user_id: 'user123',
        cookie_id: 'cookieA',
        acceptance_datetime: new Date().toISOString(),
      },
    ];

    const res = await app.inject({
      method: 'POST',
      url: '/users/cookiePolicy',
      payload,
    });

    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).message).toBe(
      'Cookie policies created successfully'
    );
    expect(
      controller.CookiesPolicyController.createUserCookiesPolicy
    ).toHaveBeenCalledOnce();
  });

  it('GET /users/cookiePolicy/:userId should return user cookie policy', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/users/cookiePolicy/user123',
    });

    expect(res.statusCode).toBe(200);
    const response = JSON.parse(res.body);
    expect(response.message).toBe('Cookie policy retrieved');
    expect(response.data.user_id).toBe('user123');
    expect(
      controller.CookiesPolicyController.getUserCookiesPolicy
    ).toHaveBeenCalledOnce();
  });
});
