// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Anthony Leon
 */
import { FastifyInstance } from 'fastify';
import fastifyCookie from '@fastify/cookie';
import fp from 'fastify-plugin';

export default fp(async (fastify: FastifyInstance) => {
  await fastify.register(fastifyCookie, {
    parseOptions: { httpOnly: true, secure: true, sameSite: 'lax' },
  });
});
