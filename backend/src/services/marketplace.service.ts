// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { SecurityConfiguration } from '@models/securityConfiguration.model.js';
import { SecurityType } from '../types/dataSource.types.js';
import { getAPIAuthInfo } from '../utils/dataLayerData/getAPIAuthInfo.js';
import { getDataFromAPI } from './dataLayerData.service.js';
import { postDataToAPI } from './marketplaceApi.service.js';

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

interface AssetMetadata {
  name: string;
  description: string;
  categories: string[];
  licence: string;
  price?: number;
}

interface UploadAssetResponse {
  id: string;
}

interface PublishAssetResponse {
  id: string;
  status: string;
}

interface UploadAndPublishAssetResult {
  data: PublishAssetResponse | null;
  errors: string[];
}

const getContentTypeFromFileName = (fileName: string): string => {
  const extension = fileName.toLowerCase().split('.').pop();
  
  const contentTypeMap: Record<string, string> = {
    pdf: 'application/pdf',
    png: 'image/png',
    jpeg: 'image/jpeg',
    jpg: 'image/jpeg',
    svg: 'image/svg+xml',
    gif: 'image/gif',
  };
  
  return contentTypeMap[extension ?? ''] ?? 'application/octet-stream';
};

const uploadAsset = async (
  url: string,
  fileBuffer: Buffer,
  fileName: string,
  authHeaders: Record<string, string>
): Promise<{ assetId: string | null; errors: string[] }> => {
  const errors: string[] = [];
  
  const contentType = getContentTypeFromFileName(fileName);
  const formData = new FormData();
  const blob = new Blob([new Uint8Array(fileBuffer)], { type: contentType });
  formData.append('file', blob, fileName);

  const uploadUrl = `${url}/assets`;
  const { body: uploadBody, errors: uploadErrors } = await postDataToAPI(
    uploadUrl,
    authHeaders,
    formData
  );

  errors.push(...uploadErrors.map(e => `Upload failed: ${e}`));

  if (!uploadBody) {
    if (uploadErrors.length === 0) {
      errors.push(`Unexpected error: No response body from ${uploadUrl}`);
    }
    return { assetId: null, errors };
  }

  try {
    const decoder = new TextDecoder('utf-8');
    const uploadJsonString = decoder.decode(uploadBody);
    const uploadResponse: UploadAssetResponse = JSON.parse(uploadJsonString);
    return { assetId: uploadResponse.id, errors };
  } catch (error: any) {
    errors.push(`Failed to parse upload response: ${error.message}`);
    return { assetId: null, errors };
  }
};

const publishAsset = async (
  url: string,
  assetId: string,
  metadata: AssetMetadata,
  authHeaders: Record<string, string>
): Promise<{ data: PublishAssetResponse | null; errors: string[] }> => {
  const errors: string[] = [];
  
  const publishUrl = `${url}/assets/${assetId}/publish`;
  const { body: publishBody, errors: publishErrors } = await postDataToAPI(
    publishUrl,
    { ...authHeaders, 'Content-Type': 'application/json' },
    metadata
  );

  errors.push(...publishErrors.map(e => `Publish failed: ${e}`));

  if (!publishBody) {
    if (publishErrors.length === 0) {
      errors.push(`Unexpected error: No response body from ${publishUrl}`);
    }
    return { data: null, errors };
  }

  try {
    const decoder = new TextDecoder('utf-8');
    const publishJsonString = decoder.decode(publishBody);
    const publishResponse: PublishAssetResponse = JSON.parse(publishJsonString);
    return { data: publishResponse, errors };
  } catch (error: any) {
    errors.push(`Failed to parse publish response: ${error.message}`);
    return { data: null, errors };
  }
};

export const uploadAndPublishAsset = async (
  url: string,
  fileBuffer: Buffer,
  fileName: string,
  metadata: AssetMetadata
): Promise<UploadAndPublishAssetResult> => {
  const allErrors: string[] = [];
  
  const securityConfig = {
    security_type_id: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
    headers: undefined,
  } as SecurityConfiguration;

  const { headers: authHeaders, errors: authErrors } =
    await getAPIAuthInfo(securityConfig);

  allErrors.push(...authErrors);

  if (authErrors.length > 0) {
    return { data: null, errors: allErrors };
  }

  const { assetId, errors: uploadErrors } = await uploadAsset(
    url,
    fileBuffer,
    fileName,
    authHeaders
  );

  allErrors.push(...uploadErrors);

  if (!assetId) {
    return { data: null, errors: allErrors };
  }

  const { data: publishResponse, errors: publishErrors } = await publishAsset(
    url,
    assetId,
    metadata,
    authHeaders
  );

  allErrors.push(...publishErrors);

  return { data: publishResponse, errors: allErrors };
};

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
