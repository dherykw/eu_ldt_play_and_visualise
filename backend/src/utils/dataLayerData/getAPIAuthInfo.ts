import { SecurityConfiguration } from '@models/securityConfiguration.model.js';
import { SecurityType } from '../../types/dataSource.types.js';
import { BaseAuthProvider } from '../../providers/auth-base.provider.js';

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
        if (
          !process.env.OAUTH2_BASE_URL ||
          !process.env.OAUTH2_REALM ||
          !process.env.OAUTH2_SERVICE_CLIENT_ID ||
          !process.env.OAUTH2_SERVICE_CLIENT_SECRET
        ) {
          errors.push(
            'Missing authServer, realm, clientId, or clientSecret for EU_LDT_IDENTITY_MANAGEMENT authentication.'
          );
          break;
        }
        try {
          const token = await BaseAuthProvider.getClientCredentialsToken(
            `${process.env.OAUTH2_BASE_URL}/realms/${process.env.OAUTH2_REALM}`,
            process.env.OAUTH2_SERVICE_CLIENT_ID,
            process.env.OAUTH2_SERVICE_CLIENT_SECRET,
            setupHeaders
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
          const token = await BaseAuthProvider.getClientCredentialsToken(
            securityConfig.auth_server,
            securityConfig.client_id,
            securityConfig.client_secret,
            setupHeaders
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
