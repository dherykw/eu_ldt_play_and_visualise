// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyReply, FastifyRequest } from 'fastify';

declare module 'fastify' {
  interface FastifyInstance {
    oauth2: {
      userinfo: (token: string) => Promise<any>; // Replace 'any' with actual User type if available
      generateAuthorizationUri: (
        request: FastifyRequest,
        reply: FastifyReply
      ) => Promise<string>;
      getAccessTokenFromAuthorizationCodeFlow: (
        request: FastifyRequest
      ) => Promise<any>; // Replace 'any' with actual Token type if available
    };
  }
}
