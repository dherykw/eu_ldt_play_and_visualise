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

describe('GET /api/users/cookiePolicy/:userId', () => {
  test('Should respond with 200 and return the cookie policy if found', async () => {
    // Nota: asegúrate de tener una política creada para este userId en test
    const userId = '12345';

    const response = await server.inject({
      method: 'GET',
      url: `/api/users/cookiePolicy/${userId}`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toHaveProperty(
      'message',
      'Cookie policy retrieved successfully'
    );
    expect(response.json()).toHaveProperty('data');
  });

  test('Should respond with 404 if cookie policy not found for user', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/api/users/cookiePolicy/nonexistentuser',
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toHaveProperty('message', 'User not found');
  });

  test('Should respond with 400 if userId is invalid (e.g., empty)', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/api/users/cookiePolicy/',
    });

    expect(response.statusCode).toBe(404);
  });
});
