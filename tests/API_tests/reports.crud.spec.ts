// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { test, expect } from '@playwright/test';
import { baseURL, newApiContext } from './utils/apiClient';

const DEFAULT_REPORT_FIELDS = {
  description: 'Test report description',
  scope: 'PUBLIC',
  plots: [],
  frecuency: 'DTSTART:20300701T090000Z\nRRULE:FREQ=DAILY;COUNT=1',
};

function randSuffix() {
  return Math.random().toString(36).slice(2, 8);
}

test.describe('Reports CRUD', () => {
  async function getMapWithLayers(api: any) {
    const getMapsRes = await api.get(baseURL + `/maps?page=1&pageSize=5`);
    expect(getMapsRes.status()).toBe(200);

    const mapsData = await getMapsRes.json();
    const maps = mapsData?.data || mapsData?.maps || mapsData;
    expect(maps.length, 'Should have at least one map').toBeGreaterThan(0);

    const existingMap = maps.find((map: any) => {
      const layerIds = map.layers?.map((l: any) => l?.layerId).filter(Boolean);
      return layerIds && layerIds.length > 0;
    });
    expect(existingMap, 'Should find a map with at least one layer with layerId').toBeDefined();

    return {
      mapId: existingMap.id,
      layerIds: existingMap.layers?.map((l: any) => l?.layerId).filter(Boolean),
    };
  }

  test('POST -> PUT -> DELETE', async () => {
    const api = await newApiContext();
    const reportName = `test-report-${randSuffix()}`;

    const { mapId, layerIds } = await getMapWithLayers(api);
    expect(layerIds.length, 'Map should have at least one layer').toBeGreaterThan(0);

    const createReportPayload: any = {
      name: reportName,
      layers: layerIds,
      ...DEFAULT_REPORT_FIELDS,
    };

    const createReportRes = await api.post(baseURL + `/maps/${mapId}/reports`, { data: createReportPayload });
    expect(createReportRes.status()).toBe(201);
    const duplicateReportRes = await api.post(baseURL + `/maps/${mapId}/reports`, { data: createReportPayload });

    const createdReport = await createReportRes.json();
    const reportId =
      createdReport?.data?.id || createdReport?.id || createdReport?.reportId || createdReport?.report?.id;
    expect(reportId, 'Report ID should be returned').toBeDefined();

    const updateReportRes = await api.put(baseURL + `/maps/${mapId}/reports/${reportId}`, {
      data: {
        ...createReportPayload,
        description: 'Updated report description',
      },
    });
    expect(updateReportRes.status()).toBe(200);

    const deleteReportRes = await api.delete(baseURL + `/maps/${mapId}/reports/${reportId}`);
    expect(deleteReportRes.status()).toBe(204);

    expect(duplicateReportRes.status(), 'Resource with same name should not be created.').toBe(409);
  });

  test('PUT should return 409 when updating with an existing name', async () => {
    const api = await newApiContext();

    const { mapId, layerIds } = await getMapWithLayers(api);

    const report1Name = `test-report-1-${randSuffix()}`;
    const report2Name = `test-report-2-${randSuffix()}`;

    const createReport1Payload: any = {
      name: report1Name,
      layers: layerIds,
      ...DEFAULT_REPORT_FIELDS,
    };

    const createReport2Payload: any = {
      name: report2Name,
      layers: layerIds,
      ...DEFAULT_REPORT_FIELDS,
    };

    const createReport1Res = await api.post(baseURL + `/maps/${mapId}/reports`, { data: createReport1Payload });
    expect(createReport1Res.status()).toBe(201);
    const report1Id = (await createReport1Res.json()).id;

    const createReport2Res = await api.post(baseURL + `/maps/${mapId}/reports`, { data: createReport2Payload });
    expect(createReport2Res.status()).toBe(201);
    const report2Id = (await createReport2Res.json()).id;

    const updateRes = await api.put(baseURL + `/maps/${mapId}/reports/${report1Id}`, {
      data: {
        ...createReport1Payload,
        name: report2Name,
      },
    });

    await api.delete(baseURL + `/maps/${mapId}/reports/${report1Id}`);
    await api.delete(baseURL + `/maps/${mapId}/reports/${report2Id}`);

    expect(updateRes.status(), 'Resource with same name should not be updated.').toBe(409);
  });
});
