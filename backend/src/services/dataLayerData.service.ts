import { DataLayer } from '@models/dataLayer.model.js';
import { DataSource } from '@models/dataSource.model.js';
import { SourceConfiguration } from '@models/sourceConfiguration.model.js';
import { SecurityConfiguration } from '@models/securityConfiguration.model.js';
import { SecurityType } from '../types/dataSource.types.js';
import { BaseAuthProvider } from '../providers/auth-base.provider.js';

interface DataLayerWithAssociations extends DataLayer {
  DataSource: DataSource & {
    SourceConfiguration: SourceConfiguration;
    SecurityConfiguration: SecurityConfiguration;
  };
}

export interface GetDataFromAPIResult {
  data: Record<string, unknown> | unknown[] | null;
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

/**
 * Obtains authentication headers based on the SecurityConfiguration.
 * @param securityConfig The SecurityConfiguration object from DataLayer.DataSource.
 * @returns An object containing the necessary HTTP headers for authentication and a list of errors.
 */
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

/**
 * Fetches DataLayer details by dataLayerId, and its associated DataSource,
 * SourceConfiguration, and SecurityConfiguration records from the database.
 * @param dataLayerId The UUID of the data layer.
 * @returns A DataLayer object including DataSource details, which will contain
 *          nested SourceConfiguration and SecurityConfiguration objects.
 */
export async function getDataFromDB(
  dataLayerId: string
): Promise<GetDataFromDBResult> {
  try {
    const dataLayer = await DataLayer.findByPk(dataLayerId, {
      include: [
        {
          model: DataSource,
          as: 'DataSource',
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

/**
 * Constructs the external API URL and combines static headers with dynamically
 * obtained authentication headers based on the SourceConfiguration.
 * This function is purely deterministic.
 * @param sourceConfig The SourceConfiguration object from DataLayer.DataSource.
 * @param authHeaders Optional authentication headers.
 * @returns An object containing the constructed URL and combined headers.
 */
export function getUrlData(
  sourceConfig: SourceConfiguration,
  authHeaders?: Record<string, string>
): { url: string; headers: Record<string, string> } {
  const { url } = sourceConfig;
  const headers = { ...sourceConfig.headers, ...authHeaders };

  return { url, headers };
}

/**
 * Makes an HTTP request to the external API using the generated URL and headers.
 * @param url The URL to fetch data from.
 * @param headers The headers to include in the request.
 * @returns The parsed JSON response and a list of errors.
 */
export async function getDataFromAPI(
  url: string,
  headers: Record<string, string>,
  timeout: number = 10000
): Promise<GetDataFromAPIResult> {
  const errors: string[] = [];
  let data: Record<string, unknown> | unknown[] | null = null;

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(timeout),
    });

    if (!response.ok) {
      errors.push(
        `HTTP error! Status: ${response.status} - ${response.statusText}`
      );
      return { data, errors };
    }

    try {
      data = await response.json();
    } catch (jsonError: any) {
      errors.push(`Malformed JSON response: ${jsonError.message}`);
      return { data: null, errors };
    }
  } catch (error: any) {
    if (error.name === 'AbortError') {
      errors.push(
        `Request timed out after ${timeout / 1000} seconds: ${error.message}`
      );
    } else if (
      error.name === 'TypeError' &&
      error.message.includes('network')
    ) {
      errors.push(`Network error during API call: ${error.message}`);
    } else {
      errors.push(
        `An unexpected error occurred during API call: ${error.message}`
      );
    }
  }

  return { data, errors };
}

/**
 * Checks if the input data is a valid GeoJSON FeatureCollection.
 * @param inputData The data to check.
 * @returns True if the data is a valid GeoJSON FeatureCollection, false otherwise.
 */
export function isGeoJSONFeatureCollection(inputData: unknown): boolean {
  return (
    typeof inputData === 'object' &&
    inputData !== null &&
    'type' in inputData &&
    (inputData as any).type === 'FeatureCollection' &&
    'features' in inputData &&
    Array.isArray((inputData as any).features)
  );
}

/**
 * Checks if the input data is a valid JSON array of objects.
 * @param inputData The data to check.
 * @returns True if the data is a valid JSON array of objects, false otherwise.
 */
export function isJsonArrayOfObjects(inputData: unknown): boolean {
  return (
    Array.isArray(inputData) &&
    inputData.every((item: any) => typeof item === 'object' && item !== null)
  );
}

/**
 * Extracts a name from a GeoJSON feature.
 * Prioritizes 'name' property, then 'id', otherwise returns null.
 * @param feature The GeoJSON feature.
 * @returns The extracted name or null if not found.
 */
export function getFeatureName(feature: any): string | null {
  if (
    feature &&
    feature.properties &&
    typeof feature.properties.name === 'string'
  ) {
    return feature.properties.name;
  }
  if (feature && typeof feature.id === 'string') {
    return feature.id;
  }
  return null;
}

/**
 * Processes GeoJSON features, extracting names and identifying malformed features.
 * @param featureCollection The GeoJSON FeatureCollection.
 * @param features The array to push extracted feature names into.
 * @param errors The array to push error messages into.
 */
export interface ProcessGeoJSONFeaturesResult {
  features: string[];
  errors: string[];
}

function processGeoJSONFeatures(featureCollection: {
  features: any[];
}): ProcessGeoJSONFeaturesResult {
  const features: string[] = [];
  const errors: string[] = [];

  featureCollection.features.forEach((feature, index) => {
    if (feature && typeof feature === 'object') {
      if (
        !('properties' in feature) ||
        typeof feature.properties !== 'object' ||
        feature.properties === null
      ) {
        errors.push(
          `Malformed GeoJSON feature (missing or invalid properties) at index ${index}.`
        );
      }

      const featureName = getFeatureName(feature);
      if (featureName) {
        features.push(featureName);
      } else {
        errors.push(
          `Could not extract name from GeoJSON feature at index ${index}.`
        );
      }
    } else {
      errors.push(
        `Malformed GeoJSON feature (not an object) at index ${index}.`
      );
    }
  });
  return { features, errors };
}

/**
 * Transforms raw data into a standardized format, handling both GeoJSON and non-GeoJSON inputs.
 * @param inputData The raw data received from the external API.
 * @returns An object containing the transformed data, extracted features, and any errors encountered.
 */
export function getDataResponse(inputData: unknown): {
  data: Record<string, unknown> | Record<string, unknown>[];
  features: string[];
  errors: string[];
} {
  let data: Record<string, unknown> | Record<string, unknown>[] = [];
  const features: string[] = [];
  const errors: string[] = [];

  if (isGeoJSONFeatureCollection(inputData)) {
    data = inputData as Record<string, unknown>;
    const { features: extractedFeatures, errors: extractedErrors } =
      processGeoJSONFeatures(inputData as { features: any[] });
    features.push(...extractedFeatures);
    errors.push(...extractedErrors);
  } else if (isJsonArrayOfObjects(inputData)) {
    data = inputData as Record<string, unknown>[];
  } else if (inputData === null || typeof inputData === 'undefined') {
    data = [];
  } else {
    errors.push('Unrecognized or invalid input format.');
    data = [];
  }

  return { data, features, errors };
}

export const fetchDataLayerData = async (
  dataLayerId: string,
  dependencies: {
    getDataFromDB: IGetDataFromDB;
    getAPIAuthInfo: IGetAPIAuthInfo;
    getDataFromAPI: IGetDataFromAPI;
  }
): Promise<{
  data: Record<string, unknown>[];
  features: string[];
  errors: string[];
}> => {
  const {
    getDataFromDB: injectedGetDataFromDB,
    getAPIAuthInfo: injectedGetAPIAuthInfo,
    getDataFromAPI: injectedGetDataFromAPI,
  } = dependencies;
  const allErrors: string[] = [];
  let data: Record<string, unknown>[] = [];
  let features: string[] = [];

  try {
    const { dataLayer: dataLayerWithConfigs, error: dbError } =
      await injectedGetDataFromDB(dataLayerId);

    if (dbError) {
      allErrors.push(dbError.message);
      return { data: [], features: [], errors: allErrors };
    }

    if (!dataLayerWithConfigs || !dataLayerWithConfigs.DataSource) {
      allErrors.push(
        `DataLayer with ID ${dataLayerId} has no associated DataSource.`
      );
      return { data: [], features: [], errors: allErrors };
    }

    // Proceed with API authentication and data fetching
    const { headers: authHeaders, errors: authErrors } =
      await injectedGetAPIAuthInfo(
        dataLayerWithConfigs.DataSource.SecurityConfiguration
      );
    allErrors.push(...authErrors);
    const { url, headers } = getUrlData(
      dataLayerWithConfigs.DataSource.SourceConfiguration,
      authHeaders
    );

    const { data: geoJson, errors: apiErrors } = await injectedGetDataFromAPI(
      url,
      headers
    );
    allErrors.push(...apiErrors);

    // Only attempt to get data response if geoJson is not null and there are no critical API errors
    if (geoJson && apiErrors.length === 0) {
      const {
        data: transformedData,
        features: transformedFeatures,
        errors: responseErrors,
      } = getDataResponse(geoJson);

      if (Array.isArray(transformedData)) {
        data = transformedData;
      } else if (transformedData !== null) {
        data = [transformedData];
      } else {
        data = [];
      }
      features = transformedFeatures;
      allErrors.push(...responseErrors);
    } else {
      data = [];
      features = [];
    }
  } catch (error: any) {
    allErrors.push(
      `An unexpected error occurred in fetchDataLayerData: ${error.message}`
    );
  }

  return { data, features, errors: allErrors };
};
