import dotenv from 'dotenv';
import { Dialect, QueryTypes, Sequelize } from 'sequelize';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import serverPromise from '../../src/index';

dotenv.config({ path: '.env.test' });

const sequelize = new Sequelize({
  dialect: process.env.DB_DIALECT as Dialect,
  host: process.env.DB_HOST,
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  logging: false,
});

let server: any;

beforeAll(async () => {
  await sequelize.sync({ force: true });
  server = await serverPromise;
  await server.ready();
});

afterAll(async () => {
  await sequelize.close();
});

describe('POST /api/users/cookiePolicy - Integración', () => {
  test('Should correctly save the cookie policy and respond with 200', async () => {
    const payload = {
      userId: '12345',
      date: new Date().toISOString(),
      content: 'User accepted all cookies',
      municipalityId: '67890',
    };

    const response = await server.inject({
      method: 'POST',
      url: '/api/users/cookiePolicy',
      payload,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toHaveProperty(
      'message',
      'Cookie policy created successfully'
    );

    const result = (await sequelize.query(
      `SELECT * FROM cookies_policy WHERE user_id = :userId`,
      {
        replacements: { userId: payload.userId },
        type: QueryTypes.SELECT,
        plain: true,
      }
    )) as { content: string } | null;

    expect(result).not.toBeNull();
    if (result) {
      expect(result.content).toBe(payload.content);
    }
  });
});
