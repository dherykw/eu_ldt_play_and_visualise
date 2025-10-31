// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Victor J. Ruiperez
 */
import { Cookie } from '../models/cookie.model.js';

export async function findCookiesService() {
  try {
    const cookies = await Cookie.findAll();
    return cookies;
  } catch (error) {
    throw new Error(`Error retrieving cookies: ${error}`);
  }
}
