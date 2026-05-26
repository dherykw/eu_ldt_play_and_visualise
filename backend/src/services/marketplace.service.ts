// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Luis Aviles
 */
import { SecurityConfiguration } from '@models/securityConfiguration.model.js';
import { SecurityType } from '../types/dataSource.types.js';
import { getAPIAuthInfo } from '../utils/dataLayerData/getAPIAuthInfo.js';
import { getDataFromAPI } from './dataLayerData.service.js';

interface PublishCategory {
  id: string;
  name: string;
  description: string;
  lifecycleStatus?: string;
  isRoot?: boolean;
  parentId?: string | null;
}

interface PublishCategoryResponse {
  id: string;
  name: string;
  description: string;
}

export const getPublishCategories = async (
  url: string
): Promise<PublishCategoryResponse[]> => {
  const securityConfig = {
    security_type_id: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
    headers: undefined,
  } as SecurityConfiguration;

  const { headers: authHeaders, errors: authErrors } =
    await getAPIAuthInfo(securityConfig);

  if (authErrors.length > 0) {
    throw new Error(`Authentication failed: ${authErrors.join(', ')}`);
  }

  const { body: apiBody, errors: apiErrors } = await getDataFromAPI(
    url,
    authHeaders
  );

  if (apiErrors.length > 0 || !apiBody) {
    throw new Error(
      `Failed to fetch categories: ${apiErrors.join(', ') || 'No data received'}`
    );
  }

  const decoder = new TextDecoder('utf-8');
  const jsonString = decoder.decode(apiBody);
  const categories: PublishCategory[] = JSON.parse(jsonString);

  return categories
    .filter((category) => category.isRoot)
    .map(({ id, name, description }) => ({ id, name, description }));
};
