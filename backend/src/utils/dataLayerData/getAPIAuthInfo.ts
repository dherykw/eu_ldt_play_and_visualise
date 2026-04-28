// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { SecurityConfiguration } from '@models/securityConfiguration.model.js';
import { SecurityType } from '../../types/dataSource.types.js';
import { BaseAuthProvider } from '../../providers/auth-base.provider.js';
import { getLDTToken } from './getLDTToken.js';
import { decryptSecret, getMasterKey } from '../secretsUtils.js';

const PRIVATE_MASTER_KEY = 'PRIVATE_MASTER_KEY';

interface Header {
  key: string;
  value: string;
}

const getConfigHeaders = (
  configHeaders: object | undefined
): Record<string, string> => {
  if (!configHeaders) {
    return {};
  }
  return (configHeaders as Header[]).reduce(
    (acc: Record<string, string>, header: Header) => {
      acc[header.key] = header.value;
      return acc;
    },
    {}
  );
};

export interface GetAPIAuthInfoResult {
  headers: Record<string, string>;
  errors: string[];
}

export async function getAPIAuthInfo(
  securityConfig: SecurityConfiguration
): Promise<GetAPIAuthInfoResult> {
  const errors: string[] = [];
  const setupHeaders = getConfigHeaders(securityConfig.headers);
  let resultHeaders: Record<string, string> = {};

  try {
    switch (securityConfig.security_type_id) {
      case SecurityType.EU_LDT_IDENTITY_MANAGEMENT:
        resultHeaders = await getLDTToken(securityConfig, setupHeaders, errors);
        break;

      case SecurityType.EXTERNAL_OAUTH2:
        if (
          !securityConfig.auth_server ||
          !securityConfig.client_id ||
          !securityConfig.client_secret
        ) {
          errors.push(
            'Missing authServer, clientId, or clientSecret for EXTERNAL_OAUTH2 authentication.'
          );
          break;
        }
        try {
          const masterKey = getMasterKey(PRIVATE_MASTER_KEY);
          const decryptedSecret = decryptSecret(
            securityConfig.client_secret,
            masterKey
          );
          const token = await BaseAuthProvider.getClientCredentialsToken(
            securityConfig.auth_server,
            securityConfig.client_id,
            decryptedSecret,
            setupHeaders,
            'openid'
          );
          resultHeaders = {
            Authorization: `Bearer ${token}`,
          };
        } catch (error: any) {
          errors.push(
            `Failed to obtain token for EXTERNAL_OAUTH2: ${error.message}`
          );
        }
        break;

      case SecurityType.OTHER:
        resultHeaders = getConfigHeaders(securityConfig.headers);
        break;

      default:
        errors.push(
          `Unsupported security type: ${securityConfig.security_type_id}`
        );
    }
  } catch (error: any) {
    errors.push(
      `An unexpected error occurred during authentication: ${error.message}`
    );
  }

  return { headers: resultHeaders, errors };
}
