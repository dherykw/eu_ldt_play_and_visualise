// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { test, expect, request } from '@playwright/test';
import { baseURL, newApiContext } from './utils/apiClient';
import { ApiUser } from '../acceptance_setup/getToken';

// TODO need to configure "Marketplace service for local tests"
// else
//{
// "error": "Error fetching publish categories",
// "details": "Marketplace service not configured"
// }
test.describe.skip('Marketplace CRUD Operations', () => {
  test('Marketplace Categories', async () => {
    const urlCategories = baseURL + '/marketplace/categories';

    const adminApi = await newApiContext(ApiUser.TOOL1_ADMIN);
    const catRes = await adminApi.get(urlCategories);
    expect(catRes.status()).toBe(200);

    const techApi = await newApiContext(ApiUser.TOOL1_TECHNICIAN);
    const catResTech = await techApi.get(urlCategories);
    expect(catResTech.status()).toBe(200);

    const userApi = await newApiContext(ApiUser.TOOL1_USER);
    const catResUser = await userApi.get(urlCategories);
    expect(catResUser.status()).toBe(403);

    const noAccessApi = await newApiContext(ApiUser.TOOL1_NOACCESS);
    const catResNoAccess = await noAccessApi.get(urlCategories);
    expect(catResNoAccess.status()).toBe(403);

    const anonApi = await request.newContext();
    const catResAnon = await anonApi.get(urlCategories);
    expect(catResAnon.status()).toBe(401);
  });
});
