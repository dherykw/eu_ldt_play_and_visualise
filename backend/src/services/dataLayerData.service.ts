// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Paez
 */
import { DataLayer } from '@models/dataLayer.model.js';
import { DataSource } from '@models/dataSource.model.js';
import { SecurityConfiguration } from '@models/securityConfiguration.model.js';
import { SourceConfiguration } from '@models/sourceConfiguration.model.js';
import { DataLayerDataType } from '../types/dataLayer.types.js';
import { SourceType } from '../types/dataSource.types.js';
import { getExpectedResponse } from '../utils/apiResponseTransformer/getExpectedResponse.js';
import { BatchResponse, getUCSResponse } from '../utils/ucs.utils.js';
import { BoundingBox } from '../utils/apiResponseTransformer/getFeaturesBounds.js';
import { IGetUCSToken } from '../utils/dataLayerData/getUCSToken.js';
import {
  DataLayerWithAssociations,
  GetDataFromAPIResult,
  GetDataFromDBResult,
  IGetAPIAuthInfo,
  IGetDataFromAPI,
  IGetDataFromDB,
} from '../utils/dataLayerData/interfaces.js';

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
  authHeaders?: Record<string, string>,
  bid?: string
): { url: string; headers: Record<string, string> } {
  let { url } = sourceConfig;
  let headers: Record<string, string> = {};

  if (bid) url = `${url}/${bid}`;

  if (Array.isArray(sourceConfig?.headers)) {
    sourceConfig.headers.forEach(
      (headerObj: { key: string; value: string }) => {
        headers[headerObj.key] = headerObj.value;
      }
    );
  }

  if (authHeaders) {
    headers = { ...headers, ...authHeaders };
  }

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
  dependencies: {
    getDataFromDB: IGetDataFromDB;
    getAPIAuthInfo: IGetAPIAuthInfo;
    getDataFromAPI: IGetDataFromAPI;
    getUCSToken: IGetUCSToken;
  },
  type: DataLayerDataType = DataLayerDataType.GEO,
  bid?: string
): Promise<{
  data: unknown;
  properties: string[];
  errors: string[];
  bounds: BoundingBox | null;
  attribution?: string | null;
  batch?: BatchResponse | null;
}> => {
  const {
    getDataFromDB: getDataFromDBImpl,
    getAPIAuthInfo: getAPIAuthInfoImpl,
    getDataFromAPI: getDataFromAPIImpl,
    getUCSToken: getUCSTokenImpl,
  } = dependencies;
  const allErrors: string[] = [];
  let data: unknown = null;
  const properties: string[] = [];
  let bounds: BoundingBox | null = null;
  let attribution: string | null = null;
  let batch: BatchResponse | null = null;

  try {
    const { dataLayer: dataLayerWithConfigs, error: dbError } =
      await getDataFromDBImpl(dataLayerId);

    if (dbError) {
      allErrors.push(dbError.message);
      return {
        data: null,
        properties: [],
        errors: allErrors,
        bounds: null,
        attribution: null,
        batch: null,
      };
    }

    if (!dataLayerWithConfigs?.datasource) {
      const errorMessage = `DataLayer with ID ${dataLayerId} has no associated DataSource.`;
      allErrors.push(errorMessage);
      return {
        data: null,
        properties: [],
        errors: allErrors,
        bounds: null,
        attribution: null,
        batch: null,
      };
    }

    attribution = dataLayerWithConfigs.datasource.attribution ?? null;

    const { headers: authHeaders, errors: authErrors } =
      await getAPIAuthInfoImpl(
        dataLayerWithConfigs.datasource.SecurityConfiguration
      );
    allErrors.push(...authErrors);

    const headers: Record<string, string> = {};

    const { url, headers: urlHeaders } = getUrlDataSetup(
      dataLayerWithConfigs.datasource.SourceConfiguration,
      authHeaders,
      bid
    );
    Object.assign(headers, urlHeaders);

    if (
      dataLayerWithConfigs?.datasource?.SourceConfiguration?.source_type_id ===
      SourceType.EU_LDT_USE_CASES_SCENARIOS
    ) {
      const {
        csrfToken,
        ucsCookie,
        errors: csrfErrors,
      } = await getUCSTokenImpl(url, getDataFromAPIImpl, authHeaders);
      allErrors.push(...csrfErrors);

      if (csrfToken && ucsCookie) {
        Object.assign(headers, {
          'X-CSRF-Token': csrfToken,
          Cookie: ucsCookie,
        });
      } else {
        allErrors.push('CSRF token or Cookie are null after handshake');
        return {
          data: null,
          properties: [],
          errors: allErrors,
          bounds: null,
          attribution,
          batch: null,
        };
      }
    }

    const {
      body: apiBody,
      headers: apiHeaders,
      errors: apiErrors,
    } = await getDataFromAPIImpl(url, headers);
    allErrors.push(...apiErrors);

    let processedBody = apiBody;
    if (
      allErrors.length === 0 &&
      dataLayerWithConfigs?.datasource?.SourceConfiguration?.source_type_id ===
      SourceType.EU_LDT_USE_CASES_SCENARIOS &&
      apiBody
    ) {
      const { body: ucsBody, errors: ucsErrors, batch: ucsBatch } = await getUCSResponse(
        apiBody,
        headers,
        url,
        getDataFromAPIImpl
      );
      processedBody = ucsBody;
      allErrors.push(...ucsErrors);
      if (ucsBatch) {
        allErrors.push(...ucsBatch.errors);
      }
      batch = ucsBatch ?? null;
    }

    if (allErrors.length === 0) {
      const {
        data: resData,
        errors: resErrors,
        properties: resProperties,
        bounds: resBounds,
      } = await getExpectedResponse(processedBody, apiHeaders, type);
      allErrors.push(...resErrors);
      properties.push(...resProperties);
      bounds = resBounds;
      data = resData;
    }
  } catch (error: any) {
    const errorMessage = `An unexpected error occurred in fetchDataLayerData: ${error.message}`;
    allErrors.push(errorMessage);
  }

  return { data, properties, errors: allErrors, bounds, attribution, batch };
};
