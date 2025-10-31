// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Elena Mengual Mesa
 */
import { FastifyReply } from 'fastify';

interface IAuthReply extends FastifyReply {
  code: (statusCode: number) => IAuthReply;
}

export { IAuthReply };
