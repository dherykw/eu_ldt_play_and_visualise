import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import serverPromise from '../../../src/index';

let server: any;

beforeAll(async () => {
  server = await serverPromise;
  await server.ready();
});

afterAll(async () => {
  await server.close();
});

describe('POST /api/users/cookiePolicy', () => {
  test('Should respond with 200 when the data is correct.', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/api/users/cookiePolicy',
      payload: {
        userId: '12345',
        date: new Date().toISOString(),
        content: 'I accept the cookie policies',
        municipalityId: '67890',
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toHaveProperty(
      'message',
      'Cookie policy created successfully'
    );
  });

  test('Should respond with 400 if there is missing information in the body.', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/api/users/cookiePolicy',
      payload: {
        userId: '12345',
        date: new Date().toISOString(),
        content: 'I accept the cookie policies',
      },
    });

    expect(response.statusCode).toBe(400);
  });

  test('Should respond with 400 if the data is invalid', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/api/users/cookiePolicy',
      payload: {
        userId: '12345',
        date: 'invalid_date',
        content: 'I accept the cookie policies',
        municipalityId: '67890',
      },
    });

    expect(response.statusCode).toBe(400);
  });
});
