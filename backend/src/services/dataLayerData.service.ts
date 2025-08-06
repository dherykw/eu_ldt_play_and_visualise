import { DataLayer } from '@models/dataLayer.model.js';
import { DataSource } from '@models/dataSource.model.js';
import { SourceConfiguration } from '@models/sourceConfiguration.model.js';
import { SecurityConfiguration } from '@models/securityConfiguration.model.js';
import { SecurityType } from '../types/dataSource.types.js';
import { BaseAuthProvider } from '../providers/auth-base.provider.js';

interface DataLayerWithAssociations extends DataLayer {
  datasource: DataSource & {
    SourceConfiguration: SourceConfiguration;
    SecurityConfiguration: SecurityConfiguration;
  };
}

export interface GetDataFromAPIResult {
  data: unknown | null;
  errors: string[];
}

export interface GetDataFromDBResult {
  dataLayer: DataLayerWithAssociations | null;
  error: Error | null;
}

export interface GetAPIAuthInfoResult {
  headers: Record<string, string>;
  errors: string[];
}

export interface IGetDataFromDB {
  (dataLayerId: string): Promise<GetDataFromDBResult>;
}

export interface IGetAPIAuthInfo {
  (securityConfig: SecurityConfiguration): Promise<GetAPIAuthInfoResult>;
}

export interface IGetDataFromAPI {
  (
    url: string,
    headers: Record<string, string>,
    timeout?: number
  ): Promise<GetDataFromAPIResult>;
}

export async function getAPIAuthInfo(
  securityConfig: SecurityConfiguration
): Promise<GetAPIAuthInfoResult> {
  const errors: string[] = [];
  let headers: Record<string, string> = {};

  try {
    switch (securityConfig.security_type_id) {
      case SecurityType.EU_LDT_IDENTITY_MANAGEMENT:
        if (
          !process.env.OAUTH2_BASE_URL ||
          !process.env.OAUTH2_CLIENT_ID ||
          !process.env.OAUTH2_CLIENT_SECRET
        ) {
          errors.push(
            'Missing environment variables for EU_LDT_IDENTITY_MANAGEMENT authentication.'
          );
          break;
        }
        try {
          const token = await BaseAuthProvider.getClientCredentialsToken(
            process.env.OAUTH2_BASE_URL,
            process.env.OAUTH2_CLIENT_ID,
            process.env.OAUTH2_CLIENT_SECRET
          );
          headers = { Authorization: `Bearer ${token}` };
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
            securityConfig.client_secret
          );
          headers = { Authorization: `Bearer ${token}` };
        } catch (error: any) {
          errors.push(
            `Failed to obtain token for EXTERNAL_OAUTH2: ${error.message}`
          );
        }
        break;

      case SecurityType.OTHER:
        if (securityConfig.headers) {
          headers = securityConfig.headers as Record<string, string>;
        }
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

  return { headers, errors };
}

export async function getDataFromDB(
  dataLayerId: string
): Promise<GetDataFromDBResult> {
  try {
    const dataLayer = await DataLayer.findByPk(dataLayerId, {
      include: [
        {
          model: DataSource,
          as: 'datasource',
          include: [
            {
              model: SourceConfiguration,
              as: 'SourceConfiguration',
            },
            {
              model: SecurityConfiguration,
              as: 'SecurityConfiguration',
            },
          ],
        },
      ],
    });

    if (!dataLayer) {
      return {
        dataLayer: null,
        error: new Error(`DataLayer with ID ${dataLayerId} not found.`),
      };
    }

    return { dataLayer: dataLayer as DataLayerWithAssociations, error: null };
  } catch (error: any) {
    return {
      dataLayer: null,
      error: new Error(
        `Failed to retrieve data layer from database: ${error.message}`
      ),
    };
  }
}

export function getUrlData(
  sourceConfig: SourceConfiguration,
  authHeaders?: Record<string, string>
): { url: string; headers: Record<string, string> } {
  const { url } = sourceConfig;
  const headers = { ...sourceConfig.headers, ...authHeaders };

  return { url, headers };
}

export async function getDataFromAPI(
  url: string,
  headers: Record<string, string>,
  timeout: number = 10000
): Promise<GetDataFromAPIResult> {
  const errors: string[] = [];
  let data: unknown | null = null;

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(timeout),
    });

    if (!response.ok) {
      errors.push(
        `HTTP error from ${new URL(url).host}. Status: ${response.status} - ${response.statusText}`
      );
      return { data, errors };
    }

    try {
      data = await response.json();
    } catch (jsonError: any) {
      errors.push(
        `Malformed JSON response from ${new URL(url).host}: ${jsonError.message}`
      );
      return { data: null, errors };
    }
  } catch (error: any) {
    if (error.name === 'AbortError') {
      errors.push(
        `Request to ${new URL(url).host} timed out after ${timeout / 1000} seconds: ${error.message}`
      );
    } else if (
      error.name === 'TypeError' &&
      error.message.includes('network')
    ) {
      errors.push(
        `Network error during API call to ${new URL(url).host}: ${error.message}`
      );
    } else {
      errors.push(
        `An error occurred during API call to ${new URL(url).host}: ${error.message}`
      );
    }
  }

  return { data, errors };
}

export const fetchDataLayerData = async (
  dataLayerId: string,
  dependencies: {
    getDataFromDB: IGetDataFromDB;
    getAPIAuthInfo: IGetAPIAuthInfo;
    getDataFromAPI: IGetDataFromAPI;
  }
): Promise<{
  data: unknown | null;
  features: string[];
  errors: string[];
}> => {
  const {
    getDataFromDB: getDataFromDBImpl,
    getAPIAuthInfo: getAPIAuthInfoImpl,
    getDataFromAPI: getDataFromAPIImpl,
  } = dependencies;
  const allErrors: string[] = [];
  let data: unknown | null = null;
  const features: string[] = [];

  try {
    const { dataLayer: dataLayerWithConfigs, error: dbError } =
      await getDataFromDBImpl(dataLayerId);

    if (dbError) {
      allErrors.push(dbError.message);
      return { data: null, features: [], errors: allErrors };
    }

    if (!dataLayerWithConfigs || !dataLayerWithConfigs.datasource) {
      const errorMessage = `DataLayer with ID ${dataLayerId} has no associated DataSource.`;
      allErrors.push(errorMessage);
      return { data: null, features: [], errors: allErrors };
    }

    const { headers: authHeaders, errors: authErrors } =
      await getAPIAuthInfoImpl(
        dataLayerWithConfigs.datasource.SecurityConfiguration
      );
    allErrors.push(...authErrors);

    const { url, headers } = getUrlData(
      dataLayerWithConfigs.datasource.SourceConfiguration,
      authHeaders
    );
    const { data: apiData, errors: apiErrors } = await getDataFromAPIImpl(
      url,
      headers
    );
    allErrors.push(...apiErrors);

    data = apiData;
  } catch (error: any) {
    const errorMessage = `An unexpected error occurred in fetchDataLayerData: ${error.message}`;
    allErrors.push(errorMessage);
  }

  return { data, features, errors: allErrors };
};
