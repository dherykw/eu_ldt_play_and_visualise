// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { expect, APIRequestContext } from '@playwright/test';

export async function getAssetData(api: APIRequestContext, baseURL: string, id: string) {
  const assetsRes = await api.get(baseURL + `/assets/${id}`);
  expect(assetsRes.status()).toBe(200);
  const assetsData = await assetsRes.json();
  
  return {
    name: assetsData.name,
    type: assetsData.type,
    deleted: assetsData.deleted,
    lineage: assetsData.lineage.map((l: any) => ({ asset_id: l.asset_id, relation: l.relation })),
    changes: assetsData.changes.map((d: { action: string; }) => d.action),
  };
}
