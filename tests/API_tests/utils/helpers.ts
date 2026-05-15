// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { expect, APIRequestContext } from '@playwright/test';
import { baseURL } from './apiClient';

function verifyField(
  testCase: string,
  actualData: any,
  expectedData: any,
  field: string,
  matcher: 'strict' | 'loose' = 'loose'
) {
  const expectMethod = matcher === 'strict' ? 'toStrictEqual' : 'toEqual';

  if (field in expectedData) {
    const expectedValue = expectedData[field];
    if (expectedValue !== undefined) {
      expect(actualData[field], `${testCase}: Field '${field}' should match expected value`)[expectMethod](
        expectedValue
      );
    } else {
      expect(actualData[field], `${testCase}: Field '${field}' should be undefined`).toBeUndefined();
    }
  } else {
    expect(actualData[field], `${testCase}: Field '${field}' should be undefined`).toBeUndefined();
  }
}

async function verifyResourceAccess(
  resourceName: string,
  listEndpoint: string,
  getByIdEndpoint: string,
  name: string,
  apiContext: APIRequestContext,
  testCase: string,
  expectedResult: {
    status: number;
    shouldBeInList: boolean;
    actions?: { readOnly: boolean; reports?: boolean };
    restricted_read?: string[];
    restricted_write?: string[];
  }
) {
  const filters = JSON.stringify([{ field: 'name', op: 'lk', value: name }]);
  const listRes = await apiContext.get(baseURL + `${listEndpoint}?filters=${encodeURIComponent(filters)}`);
  expect(listRes.status()).toBe(200);

  const listData = await listRes.json();
  const foundInList = listData.find((item: any) => item.name === name);

  if (expectedResult.shouldBeInList) {
    expect(foundInList, `${testCase}: ${resourceName} should be visible in the list`).toBeDefined();
  } else {
    expect(foundInList, `${testCase}: ${resourceName} should not be visible in the list`).toBeUndefined();
  }

  const getRes = await apiContext.get(baseURL + getByIdEndpoint);
  const actualStatus = getRes.status();
  expect(actualStatus, `${testCase}: Expected status ${expectedResult.status}`).toBe(expectedResult.status);

  if (actualStatus === 200) {
    const getResData = await getRes.json();

    verifyField(testCase, getResData, expectedResult, 'actions', 'strict');
    verifyField(testCase, getResData, expectedResult, 'restricted_read');
    verifyField(testCase, getResData, expectedResult, 'restricted_write');
  }
}

export async function verifyMapAccess(
  id: string,
  name: string,
  apiContext: APIRequestContext,
  testCase: string,
  expectedResult: {
    status: number;
    shouldBeInList: boolean;
    actions?: { readOnly: boolean; reports: boolean };
    restricted_read?: string[];
    restricted_write?: string[];
  }
) {
  return verifyResourceAccess('Map', '/maps', `/maps/${id}`, name, apiContext, testCase, expectedResult);
}

export async function verifyReportAccess(
  mapId: string,
  reportId: string,
  name: string,
  apiContext: APIRequestContext,
  testCase: string,
  expectedResult: {
    status: number;
    shouldBeInList: boolean;
    actions?: { readOnly: boolean };
    restricted_read?: string[];
    restricted_write?: string[];
  }
) {
  return verifyResourceAccess(
    'Report',
    '/reports',
    `/maps/${mapId}/reports/${reportId}`,
    name,
    apiContext,
    testCase,
    expectedResult
  );
}
