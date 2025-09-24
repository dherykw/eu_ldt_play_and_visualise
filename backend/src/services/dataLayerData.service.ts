import { DataLayer } from '@models/dataLayer.model.js';
import { DataSource } from '@models/dataSource.model.js';
import { SourceConfiguration } from '@models/sourceConfiguration.model.js';
import { SecurityConfiguration } from '@models/securityConfiguration.model.js';
import { SecurityType } from '../types/dataSource.types.js';
import { DataLayerDataType } from '../types/dataLayer.types.js';
import { BaseAuthProvider } from '../providers/auth-base.provider.js';
import { getExpectedResponse } from '../utils/apiResponseTransformer/getExpectedResponse.js';
import { BoundingBox } from '../utils/apiResponseTransformer/getFeaturesBounds.js';

export interface DataLayerWithAssociations extends DataLayer {
  datasource: DataSource & {
    SourceConfiguration: SourceConfiguration;
    SecurityConfiguration: SecurityConfiguration;
  };
}

export interface GetDataFromAPIResult {
  body: ArrayBuffer | null;
  headers: Record<string, string>;
  errors: string[];
}

export interface GetDataFromDBResult {
  dataLayer: DataLayerWithAssociations | null;
  error: Error | null;
}

function parseCookieData(cookieString: string): Record<string, string> | null {
  try {
    const cookieData: Record<string, string> = {};
    cookieString.split('; ').forEach((cookie) => {
      const [key, value] = cookie.split('=');
      if (key && value) {
        cookieData[key.trim()] = value.trim();
      }
    });

    if (Object.keys(cookieData).length > 0) {
      return cookieData;
    }
    return null;
  } catch {
    return null;
  }
}

export interface GetAPIAuthInfoResult {
  headers: Record<string, string>;
  errors: string[];
}

export type IGetDataFromDB = (
  dataLayerId: string
) => Promise<GetDataFromDBResult>;

export type IGetAPIAuthInfo = (
  securityConfig: SecurityConfiguration,
  cookieHeader: string
) => Promise<GetAPIAuthInfoResult>;

export type IGetDataFromAPI = (
  url: string,
  headers: Record<string, string>,
  timeout?: number
) => Promise<GetDataFromAPIResult>;

export async function getAPIAuthInfo(
  securityConfig: SecurityConfiguration,
  cookieHeader: string
): Promise<GetAPIAuthInfoResult> {
  const errors: string[] = [];
  let headers: Record<string, string> = {};

  try {
    switch (securityConfig.security_type_id) {
      case SecurityType.EU_LDT_IDENTITY_MANAGEMENT:
        if (!cookieHeader) {
          errors.push(
            'Missing cookieHeader for EU_LDT_IDENTITY_MANAGEMENT authentication.'
          );
          break;
        }
        {
          const parsedCookies = parseCookieData(cookieHeader);
          if (parsedCookies?.access_token) {
            headers = {
              Cookie: `access_token=${parsedCookies.access_token}`,
              Authorization: `Bearer ${parsedCookies.access_token}`,
            };
          }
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

export function getUrlDataSetup(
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
  let body: ArrayBuffer | null = null;
  const responseHeaders: Record<string, string> = {};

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
      return { body: null, headers: {}, errors };
    }

    body = await response.arrayBuffer();
    response.headers.forEach((value, key) => {
      responseHeaders[key] = value;
    });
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

  return { body, headers: responseHeaders, errors };
}

export const fetchDataLayerData = async (
  dataLayerId: string,
  cookieHeader: string,
  dependencies: {
    getDataFromDB: IGetDataFromDB;
    getAPIAuthInfo: IGetAPIAuthInfo;
    getDataFromAPI: IGetDataFromAPI;
  },
  type: DataLayerDataType = DataLayerDataType.GEO
): Promise<{
  data: unknown;
  properties: string[];
  errors: string[];
  bounds: BoundingBox | null;
}> => {
  const {
    getDataFromDB: getDataFromDBImpl,
    getAPIAuthInfo: getAPIAuthInfoImpl,
    getDataFromAPI: getDataFromAPIImpl,
  } = dependencies;
  const allErrors: string[] = [];
  let data: unknown = null;
  const properties: string[] = [];
  let bounds: BoundingBox | null = null;

  try {
    const { dataLayer: dataLayerWithConfigs, error: dbError } =
      await getDataFromDBImpl(dataLayerId);

    if (dbError) {
      allErrors.push(dbError.message);
      return { data: null, properties: [], errors: allErrors, bounds: null };
    }

    if (!dataLayerWithConfigs?.datasource) {
      const errorMessage = `DataLayer with ID ${dataLayerId} has no associated DataSource.`;
      allErrors.push(errorMessage);
      return { data: null, properties: [], errors: allErrors, bounds: null };
    }

    const { headers: authHeaders, errors: authErrors } =
      await getAPIAuthInfoImpl(
        dataLayerWithConfigs.datasource.SecurityConfiguration,
        cookieHeader
      );
    allErrors.push(...authErrors);

    const { url, headers } = getUrlDataSetup(
      dataLayerWithConfigs.datasource.SourceConfiguration,
      authHeaders
    );
    const {
      body: apiBody,
      headers: apiHeaders,
      errors: apiErrors,
    } = await getDataFromAPIImpl(url, headers);
    allErrors.push(...apiErrors);

    if (allErrors.length === 0) {
      const {
        data: resData,
        errors: resErrors,
        features: resFeatures,
        bounds: resBounds,
      } = await getExpectedResponse(apiBody, apiHeaders, type);
      allErrors.push(...resErrors);
      properties.push(...resFeatures);
      bounds = resBounds;
      data = resData;
    }
  } catch (error: any) {
    const errorMessage = `An unexpected error occurred in fetchDataLayerData: ${error.message}`;
    allErrors.push(errorMessage);
  }

  return { data, properties, errors: allErrors, bounds };
};
