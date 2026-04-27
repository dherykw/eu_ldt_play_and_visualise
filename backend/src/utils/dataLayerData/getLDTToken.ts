// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { SecurityConfiguration } from '@models/securityConfiguration.model.js';
import { BaseAuthProvider } from '../../providers/auth-base.provider.js';

export async function getLDTToken(
  securityConfig: SecurityConfiguration,
  setupHeaders: Record<string, string>,
  errors: string[]
): Promise<Record<string, string>> {
  let resultHeaders: Record<string, string> = {};
  if (
    !process.env.OAUTH2_BASE_URL ||
    !process.env.OAUTH2_REALM ||
    !process.env.OAUTH2_CLIENT_ID ||
    !process.env.OAUTH2_CLIENT_SECRET
  ) {
    errors.push(
      'Missing authServer, realm, clientId, or clientSecret for EU_LDT_IDENTITY_MANAGEMENT authentication.'
    );
    return {};
  }
  try {
    const token = await BaseAuthProvider.getClientCredentialsToken(
      `${process.env.OAUTH2_BASE_URL}/realms/${process.env.OAUTH2_REALM}/protocol/openid-connect/token`,
      process.env.OAUTH2_CLIENT_ID,
      process.env.OAUTH2_CLIENT_SECRET,
      setupHeaders,
      'openid'
    );
    resultHeaders = {
      Authorization: `Bearer ${token}`,
      Cookie: `access_token=${token}`,
    };
  } catch (error: any) {
    errors.push(
      `Failed to obtain token for EU_LDT_IDENTITY_MANAGEMENT: ${error.message}`
    );
  }
  return resultHeaders;
}
