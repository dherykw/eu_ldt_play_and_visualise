// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { RouteGenericInterface } from 'fastify';

export interface CookiePolicyBody {
  acceptance_datetime: Date;
  cookie_id: string;
}

export interface CookiePolicyParams {
  userId: string;
}

export interface CookiePolicyRoute extends RouteGenericInterface {
  Body: CookiePolicyBody[];
  Params: CookiePolicyParams;
}
