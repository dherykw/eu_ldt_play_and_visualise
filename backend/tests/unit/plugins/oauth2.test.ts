import { describe, expect, test, vi } from 'vitest';
import Fastify from 'fastify';
import oauth2Plugin from '../../../src/plugins/oauth2';

describe('OAuth2 Plugin', () => {
  test('throws error when required env vars are missing', async () => {
    const fastify = Fastify();
    const register = fastify.register(oauth2Plugin);
    await expect(register).rejects.toThrow(
      'OAuth2 configuration is incomplete'
    );
  });
});
