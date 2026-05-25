// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { test, expect, APIRequestContext, request } from '@playwright/test';
import { baseURL, newApiContext } from './utils/apiClient';
import { getAssetData } from './utils/checkAssets';
import { verifyReportAccess } from './utils/helpers';
import { ApiUser } from '../acceptance_setup/getToken';

const DEFAULT_REPORT_FIELDS = {
  description: 'Test report description',
  scope: 'PUBLIC',
  plots: [],
  frecuency: 'DTSTART:20300701T090000Z\nRRULE:FREQ=DAILY;COUNT=1',
  restricted_read: ['test_restricted_read', 'other.users'],
  restricted_write: ['test_restricted_write'],
};

function randSuffix() {
  return Math.random().toString(36).slice(2, 8);
}

test.describe('Reports CRUD', () => {
  async function getMapWithLayers(
    api: APIRequestContext,
    filter?: Array<{ field: string; op: string; value: string | boolean | number }>
  ) {
    const queryParams = new URLSearchParams({ page: '1', pageSize: '20' });
    if (filter) {
      queryParams.append('filter', JSON.stringify(filter));
    }
    const getMapsRes = await api.get(baseURL + `/maps?${queryParams.toString()}`);
    expect(getMapsRes.status()).toBe(200);

    const mapsData = await getMapsRes.json();

    expect(mapsData.data.length, 'Should have at least one map').toBeGreaterThan(0);

    const existingMap = mapsData.data.find((map: any) => {
      const layerIds = map.layers?.map((l: any) => l?.layerId).filter(Boolean);
      const plotIds = map.plots?.map((p: any) => p?.id).filter(Boolean);
      return layerIds && layerIds.length > 0 && plotIds && plotIds.length > 0;
    });
    expect(existingMap, 'Should find a map with at least one layer and one plot').toBeDefined();

    return {
      mapId: existingMap.id,
      style_url: existingMap.style_url,
      layerIds: existingMap.layers?.map((l: any) => l?.layerId).filter(Boolean),
      dataLayersIds: existingMap.layers?.map((l: any) => l?.id).filter(Boolean),
      layers: existingMap.layers,
      plotIds: existingMap.plots?.map((p: any) => p?.id).filter(Boolean),
    };
  }

  test('POST -> PUT -> DELETE', async () => {
    const api = await newApiContext();
    const reportName = `test-report-${randSuffix()}`;

    const { mapId, layerIds, dataLayersIds, plotIds } = await getMapWithLayers(api);
    expect(layerIds.length, 'Map should have at least one layer').toBeGreaterThan(0);
    expect(plotIds.length, 'Map should have at least one plot').toBeGreaterThan(0);

    const createReportPayload: any = {
      ...DEFAULT_REPORT_FIELDS,
      name: reportName,
      layers: layerIds,
      plots: plotIds,
    };

    const createReportRes = await api.post(baseURL + `/maps/${mapId}/reports`, { data: createReportPayload });
    expect(createReportRes.status()).toBe(201);

    const createdReport = await createReportRes.json();
    const reportId = createdReport.id;
    expect(reportId, 'Report ID should be returned').toBeDefined();

    const layersLineage = dataLayersIds.map((layerId: string) => ({ asset_id: layerId, relation: 'USES' }));
    const plotsLineage = plotIds.map((plotId: string) => ({ asset_id: plotId, relation: 'USES' }));

    const createAssetData = await getAssetData(api, baseURL, reportId);
    expect(createAssetData).toStrictEqual({
      name: reportName,
      type: 'Report',
      deleted: false,
      lineage: [{ asset_id: mapId, relation: 'CHILD' }, ...layersLineage, ...plotsLineage],
      changes: ['CREATE'],
    });

    const createRelatedParent = await getAssetData(api, baseURL, mapId);
    const createRelatedLineage = createRelatedParent.lineage.filter(
      (l: { asset_id: string }) => l.asset_id === reportId
    );
    expect(createRelatedLineage).toStrictEqual([{ asset_id: reportId, relation: 'PARENT' }]);

    const duplicateReportRes = await api.post(baseURL + `/maps/${mapId}/reports`, { data: createReportPayload });

    const newName = `updated-${reportName}`;
    const updateReportRes = await api.put(baseURL + `/maps/${mapId}/reports/${reportId}`, {
      data: {
        ...createReportPayload,
        name: newName,
        description: 'Updated report description',
        plots: [],
      },
    });
    expect(updateReportRes.status()).toBe(200);

    const updateAssetData = await getAssetData(api, baseURL, reportId);
    expect(updateAssetData).toStrictEqual({
      name: newName,
      type: 'Report',
      deleted: false,
      lineage: [{ asset_id: mapId, relation: 'CHILD' }, ...layersLineage],
      changes: ['CREATE', 'UPDATE'],
    });

    const updateRelatedParent = await getAssetData(api, baseURL, mapId);
    const updateRelatedLineage = updateRelatedParent.lineage.filter(
      (l: { asset_id: string }) => l.asset_id === reportId
    );
    expect(updateRelatedLineage).toStrictEqual([{ asset_id: reportId, relation: 'PARENT' }]);

    const deleteReportRes = await api.delete(baseURL + `/maps/${mapId}/reports/${reportId}`);
    expect(deleteReportRes.status()).toBe(204);

    const deleteAssetData = await getAssetData(api, baseURL, reportId);
    expect(deleteAssetData).toStrictEqual({
      name: newName,
      type: 'Report',
      deleted: true,
      lineage: [{ asset_id: mapId, relation: 'CHILD' }],
      changes: ['CREATE', 'UPDATE', 'DELETE'],
    });

    const deleteRelatedParent = await getAssetData(api, baseURL, mapId);
    const deleteRelatedLineage = deleteRelatedParent.lineage.filter(
      (l: { asset_id: string }) => l.asset_id === reportId
    );
    expect(deleteRelatedLineage).toStrictEqual([]);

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

  ['PUBLIC', 'PRIVATE'].forEach((targetScope) => {
    test(`PUT should clear restricted fields when changing from RESTRICTED to ${targetScope}`, async () => {
      const api = await newApiContext();
      const reportName = `test-report-restricted-${randSuffix()}`;

      const { mapId, layerIds, plotIds } = await getMapWithLayers(api);

      const createReportPayload: any = {
        ...DEFAULT_REPORT_FIELDS,
        name: reportName,
        scope: 'RESTRICTED',
        layers: layerIds,
        plots: plotIds,
      };

      const createReportRes = await api.post(baseURL + `/maps/${mapId}/reports`, { data: createReportPayload });
      expect(createReportRes.status()).toBe(201);

      const createdReport = await createReportRes.json();
      const reportId = createdReport.id;
      expect(reportId, 'Report ID should be returned').toBeDefined();

      const getCreatedRes = await api.get(baseURL + `/maps/${mapId}/reports/${reportId}`);
      expect(getCreatedRes.status()).toBe(200);
      const createdData = await getCreatedRes.json();
      expect(createdData.scope).toBe('RESTRICTED');
      expect(createdData.restricted_read).toEqual(DEFAULT_REPORT_FIELDS.restricted_read);
      expect(createdData.restricted_write).toEqual(DEFAULT_REPORT_FIELDS.restricted_write);

      const updateRes = await api.put(baseURL + `/maps/${mapId}/reports/${reportId}`, {
        data: {
          ...createReportPayload,
          scope: targetScope,
        },
      });
      expect(updateRes.status()).toBe(200);

      const getUpdatedRes = await api.get(baseURL + `/maps/${mapId}/reports/${reportId}`);
      expect(getUpdatedRes.status()).toBe(200);
      const updatedData = await getUpdatedRes.json();
      expect(updatedData.scope).toBe(targetScope);
      expect(
        updatedData.restricted_read,
        `restricted_read should be undefined when scope is ${targetScope}`
      ).toBeUndefined();
      expect(
        updatedData.restricted_write,
        `restricted_write should be undefined when scope is ${targetScope}`
      ).toBeUndefined();

      await api.delete(baseURL + `/maps/${mapId}/reports/${reportId}`);
    });
  });

  test('Anonymous user - PUBLIC Reports', async () => {
    const api = await newApiContext();
    const reportName = `test-public-report-${randSuffix()}`;

    const { mapId, layerIds, plotIds } = await getMapWithLayers(api);

    const createReportPayload: any = {
      ...DEFAULT_REPORT_FIELDS,
      name: reportName,
      scope: 'PUBLIC',
      layers: layerIds,
      plots: plotIds,
    };

    const createReportRes = await api.post(baseURL + `/maps/${mapId}/reports`, { data: createReportPayload });
    expect(createReportRes.status()).toBe(201);

    const createdReport = await createReportRes.json();
    const reportId = createdReport.id;
    expect(reportId, 'Report ID should be returned').toBeDefined();

    const listResUser = await api.get(baseURL + `/reports`);
    expect(listResUser.status()).toBe(200);
    const listDataUser = await listResUser.json();
    const found = listDataUser.find((r: any) => r.id === reportId);
    expect(found, 'Created report should be visible in the list').toBeDefined();

    const getMapByIdResUser = await api.get(baseURL + `/maps/${mapId}`);
    expect(getMapByIdResUser.status(), 'Should be able to access parent Map details').toBe(200);
    const getMapByIdDataUser = await getMapByIdResUser.json();
    expect(getMapByIdDataUser.actions, 'Parent Map actions should be readOnly and reports').toStrictEqual({
      readOnly: false,
      reports: true,
    });

    const getByIdResUser = await api.get(baseURL + `/maps/${mapId}/reports/${reportId}`);
    expect(getByIdResUser.status(), 'Created report should be retrievable by ID').toBe(200);
    const getByIdDataUser = await getByIdResUser.json();
    expect(getByIdDataUser.restricted_read).toBeUndefined();
    expect(getByIdDataUser.restricted_write).toBeUndefined();

    const reportDetailsResUser = await api.get(baseURL + `/maps/${mapId}/reports/${reportId}`);
    expect(reportDetailsResUser.status(), 'Should be able to access Report Details').toBe(200);
    const reportDetailsDataUser = await reportDetailsResUser.json();
    expect(reportDetailsDataUser.actions.readOnly, 'Report Details should not be readOnly').toBe(false);
    expect(reportDetailsDataUser.instances, 'Report should not have instances').toBe(0);
    expect(reportDetailsDataUser.restricted_read).toBeUndefined();
    expect(reportDetailsDataUser.restricted_write).toBeUndefined();

    const generateInstanceUser = await api.get(baseURL + `/maps/${mapId}/reports/${reportId}/file`);
    expect(generateInstanceUser.status(), 'Created report instance should be generated and retrievable by ID').toBe(
      200
    );

    const listInstancesUser = await api.get(baseURL + `/instances`);
    expect(listInstancesUser.status(), 'Should be able to list report instances').toBe(200);
    const listInstancesDataUser = await listInstancesUser.json();

    const foundInstanceUser = listInstancesDataUser.find((r: any) => r.report_id === reportId);
    expect(foundInstanceUser, 'Created report instance should be visible in the list').toBeDefined();

    const reportWithInstance = await api.get(baseURL + `/maps/${mapId}/reports/${reportId}`);
    expect(reportWithInstance.status(), 'Should be able to access Report Details').toBe(200);
    const reportWithInstanceData = await reportWithInstance.json();
    expect(reportWithInstanceData.instances, 'Report should have instances').toBe(1);

    const instanceFileUser = await api.get(
      baseURL + `/maps/${mapId}/reports/${reportId}/instances/${foundInstanceUser.id}/file`
    );
    expect(instanceFileUser.status(), 'Created report instance file should be retrievable by ID').toBe(200);

    const anonApi = await request.newContext({ baseURL });
    const listResAnon = await anonApi.get(baseURL + `/reports`);
    expect(listResAnon.status()).toBe(200);

    const listDataAnon = await listResAnon.json();
    const allPublicReports = listDataAnon.every((r: any) => r.scope === 'PUBLIC' && r.actions.readOnly === true);
    expect(allPublicReports, 'All reports visible to anonymous users should be PUBLIC and readOnly').toBe(true);

    const foundReportsAnon = listDataAnon.find((r: any) => r.id === reportId);
    expect(foundReportsAnon, 'PUBLIC report should be visible to anonymous users').toBeDefined();
    expect(foundReportsAnon.actions.readOnly, 'Report should be readOnly for anonymous users').toBe(true);

    const getByIdResAnon = await anonApi.get(baseURL + `/maps/${mapId}/reports/${reportId}`);
    expect(getByIdResAnon.status(), 'PUBLIC report should be retrievable by anonymous users').toBe(200);

    const generateInstanceAnon = await anonApi.get(baseURL + `/maps/${mapId}/reports/${reportId}/file`);
    expect(generateInstanceAnon.status(), 'PUBLIC report instance should not be generated by anonymous users').toBe(
      401
    );

    const listInstancesAnon = await anonApi.get(baseURL + `/instances`);
    expect(listInstancesAnon.status(), 'Should be able to list report instances').toBe(200);

    const listInstancesDataAnon = await listInstancesAnon.json();
    const allPublicInstances = listInstancesDataAnon.every((r: any) => r.report.scope === 'PUBLIC');
    expect(allPublicInstances, 'All report instances visible to anonymous users should be PUBLIC').toBe(true);

    const foundInstanceAnon = listInstancesDataAnon.find((r: any) => r.report_id === reportId);
    expect(foundInstanceAnon, 'Created PUBLIC report instance should be visible to anonymous users').toBeDefined();

    const instanceFileAnon = await anonApi.get(
      baseURL + `/maps/${mapId}/reports/${reportId}/instances/${foundInstanceAnon.id}/file`
    );
    expect(instanceFileAnon.status(), 'PUBLIC report instance file should be retrievable by anonymous users').toBe(200);

    const deleteReportRes = await api.delete(baseURL + `/maps/${mapId}/reports/${reportId}`);
    expect(deleteReportRes.status()).toBe(204);
  });

  ['PRIVATE', 'RESTRICTED'].forEach((scope) => {
    test(`Anonymous user - ${scope} Reports`, async () => {
      const api = await newApiContext();
      const reportName = `test-report-${randSuffix()}`;

      const { mapId, layerIds, plotIds } = await getMapWithLayers(api);

      const createReportPayload: any = {
        ...DEFAULT_REPORT_FIELDS,
        name: reportName,
        scope,
        layers: layerIds,
        plots: plotIds,
      };

      const createReportRes = await api.post(baseURL + `/maps/${mapId}/reports`, { data: createReportPayload });
      expect(createReportRes.status()).toBe(201);

      const createdReport = await createReportRes.json();
      const reportId = createdReport.id;
      expect(reportId, 'Report ID should be returned').toBeDefined();

      const listResUser = await api.get(baseURL + `/reports`);
      expect(listResUser.status()).toBe(200);
      const listDataUser = await listResUser.json();
      const found = listDataUser.find((r: any) => r.id === reportId);
      expect(found, 'Created report should be visible in the list').toBeDefined();

      const getByIdResUser = await api.get(baseURL + `/maps/${mapId}/reports/${reportId}`);
      expect(getByIdResUser.status(), 'Created report should be retrievable by ID').toBe(200);

      const reportDetailsResUser = await api.get(baseURL + `/maps/${mapId}/reports/${reportId}`);
      expect(reportDetailsResUser.status(), 'Should be able to access Report Details').toBe(200);
      const reportDetailsDataUser = await reportDetailsResUser.json();
      expect(reportDetailsDataUser.actions.readOnly, 'Report Details should not be readOnly').toBe(false);

      if (scope === 'RESTRICTED') {
        expect(reportDetailsDataUser.restricted_read).toEqual(DEFAULT_REPORT_FIELDS.restricted_read);
        expect(reportDetailsDataUser.restricted_write).toEqual(DEFAULT_REPORT_FIELDS.restricted_write);
      } else {
        expect(reportDetailsDataUser.restricted_read).toBeUndefined();
        expect(reportDetailsDataUser.restricted_write).toBeUndefined();
      }

      const generateInstanceUser = await api.get(baseURL + `/maps/${mapId}/reports/${reportId}/file`);
      expect(generateInstanceUser.status(), 'Created report instance should be generated and retrievable by ID').toBe(
        200
      );

      const listInstancesUser = await api.get(baseURL + `/instances`);
      expect(listInstancesUser.status(), 'Should be able to list report instances').toBe(200);
      const listInstancesDataUser = await listInstancesUser.json();

      const foundInstanceUser = listInstancesDataUser.find((r: any) => r.report_id === reportId);
      expect(foundInstanceUser, 'Created report instance should be visible in the list').toBeDefined();

      const instanceFileUser = await api.get(
        baseURL + `/maps/${mapId}/reports/${reportId}/instances/${foundInstanceUser.id}/file`
      );
      expect(instanceFileUser.status(), 'Created report instance file should be retrievable by ID').toBe(200);

      const anonApi = await request.newContext({ baseURL });
      const listResAnon = await anonApi.get(baseURL + `/reports`);
      expect(listResAnon.status()).toBe(200);

      const listDataAnon = await listResAnon.json();
      const allPublicReports = listDataAnon.every((r: any) => r.scope === 'PUBLIC' && r.actions.readOnly === true);
      expect(allPublicReports, 'All reports visible to anonymous users should be PUBLIC and readOnly').toBe(true);

      const foundReportsAnon = listDataAnon.find((r: any) => r.id === reportId);
      expect(foundReportsAnon, `${scope} report should not be visible to anonymous users`).toBeUndefined();

      const getByIdResAnon = await anonApi.get(baseURL + `/maps/${mapId}/reports/${reportId}`);
      expect(getByIdResAnon.status(), `${scope} report should return 403 for anonymous users`).toBe(403);

      const generateInstanceAnon = await anonApi.get(baseURL + `/maps/${mapId}/reports/${reportId}/file`);
      expect(generateInstanceAnon.status(), `${scope} generate instance should return 401 for anonymous users`).toBe(
        401
      );

      const listInstancesAnon = await anonApi.get(baseURL + `/instances`);
      expect(listInstancesAnon.status(), 'Should be able to list report instances').toBe(200);

      const listInstancesDataAnon = await listInstancesAnon.json();
      const allPublicInstances = listInstancesDataAnon.every((r: any) => r.report.scope === 'PUBLIC');
      expect(allPublicInstances, 'All report instances visible to anonymous users should be PUBLIC').toBe(true);

      const foundInstanceAnon = listInstancesDataAnon.find((r: any) => r.report_id === reportId);
      expect(foundInstanceAnon, 'Created report instance should not be visible in the list').toBeUndefined();

      const instanceFileAnon = await anonApi.get(
        baseURL + `/maps/${mapId}/reports/${reportId}/instances/${foundInstanceUser.id}/file`
      );
      expect(
        instanceFileAnon.status(),
        'Created report instance file should not be retrievable by anonymous users'
      ).toBe(403);

      const deleteReportRes = await api.delete(baseURL + `/maps/${mapId}/reports/${reportId}`);
      expect(deleteReportRes.status()).toBe(204);
    });
  });

  test('RESTRICTED report on PUBLIC map should works as expected', async () => {
    const adminApi = await newApiContext(ApiUser.TOOL1_ADMIN);
    const technicianApi = await newApiContext(ApiUser.TOOL1_TECHNICIAN);
    const userApi = await newApiContext(ApiUser.TOOL1_USER);

    const mapFilter = [
      { field: 'scope', op: 'eq', value: 'PUBLIC' },
      { field: 'actions.reports', op: 'eq', value: false },
    ];
    const { mapId, layerIds, plotIds } = await getMapWithLayers(adminApi, mapFilter);

    const name = `test-report-restricted-${randSuffix()}`;

    const createPayload: any = {
      ...DEFAULT_REPORT_FIELDS,
      name,
      scope: 'RESTRICTED',
      restricted_read: ['test_restricted_read'],
      restricted_write: ['test_restricted_write'],
      layers: layerIds,
      plots: plotIds,
    };

    const createRes = await adminApi.post(baseURL + `/maps/${mapId}/reports`, { data: createPayload });
    expect(createRes.status()).toBe(201);

    const created = await createRes.json();
    const reportId = created?.id;
    expect(reportId, 'Report ID should be returned').toBeDefined();

    // Report only ADMIN
    await verifyReportAccess(mapId, reportId, name, adminApi, 'ADMIN', {
      status: 200,
      shouldBeInList: true,
      actions: { readOnly: false },
      restricted_read: createPayload.restricted_read,
      restricted_write: createPayload.restricted_write,
    });

    await verifyReportAccess(mapId, reportId, name, technicianApi, 'TECHNICIAN without access', {
      status: 403,
      shouldBeInList: false,
    });

    await verifyReportAccess(mapId, reportId, name, userApi, 'USER without access', {
      status: 403,
      shouldBeInList: false,
    });

    // Read access for all users
    const newRestrictedRead = [...createPayload.restricted_read, 'scope.openid'];
    const updateResReadAccess = await adminApi.put(baseURL + `/maps/${mapId}/reports/${reportId}`, {
      data: {
        ...createPayload,
        restricted_read: newRestrictedRead,
      },
    });
    expect(updateResReadAccess.status()).toBe(200);

    await verifyReportAccess(mapId, reportId, name, adminApi, 'ADMIN', {
      status: 200,
      shouldBeInList: true,
      actions: { readOnly: false },
      restricted_read: newRestrictedRead,
      restricted_write: createPayload.restricted_write,
    });

    await verifyReportAccess(mapId, reportId, name, technicianApi, 'TECHNICIAN with read access', {
      status: 200,
      shouldBeInList: true,
      actions: { readOnly: true },
      restricted_read: newRestrictedRead,
      restricted_write: createPayload.restricted_write,
    });

    const technicianTryToEdit = await technicianApi.put(baseURL + `/maps/${mapId}/reports/${reportId}`, {
      data: {
        ...createPayload,
        restricted_read: newRestrictedRead,
      },
    });
    expect(technicianTryToEdit.status(), 'Technician should not be able to edit with read-only access').toBe(403);

    const technicianTryToDelete = await technicianApi.delete(baseURL + `/maps/${mapId}/reports/${reportId}`);
    expect(technicianTryToDelete.status(), 'Technician should not be able to delete with read-only access').toBe(403);

    await verifyReportAccess(mapId, reportId, name, userApi, 'USER with read access', {
      status: 200,
      shouldBeInList: true,
      actions: { readOnly: true },
      restricted_read: newRestrictedRead,
      restricted_write: createPayload.restricted_write,
    });

    const userTryToEdit = await userApi.put(baseURL + `/maps/${mapId}/reports/${reportId}`, {
      data: {
        ...createPayload,
        restricted_read: newRestrictedRead,
      },
    });
    expect(userTryToEdit.status(), 'User should not be able to edit with read-only access').toBe(403);

    const userTryToDelete = await userApi.delete(baseURL + `/maps/${mapId}/reports/${reportId}`);
    expect(userTryToDelete.status(), 'User should not be able to delete with read-only access').toBe(403);

    // Full access for all logged users
    const newRestrictedWrite = [...createPayload.restricted_write, 'scope.openid'];
    const updateResWriteAccess = await adminApi.put(baseURL + `/maps/${mapId}/reports/${reportId}`, {
      data: {
        ...createPayload,
        restricted_write: newRestrictedWrite,
      },
    });
    expect(updateResWriteAccess.status()).toBe(200);

    await verifyReportAccess(mapId, reportId, name, adminApi, 'ADMIN', {
      status: 200,
      shouldBeInList: true,
      actions: { readOnly: false },
      restricted_read: createPayload.restricted_read,
      restricted_write: newRestrictedWrite,
    });

    await verifyReportAccess(mapId, reportId, name, technicianApi, 'TECHNICIAN with write access', {
      status: 200,
      shouldBeInList: true,
      actions: { readOnly: false },
      restricted_read: createPayload.restricted_read,
      restricted_write: newRestrictedWrite,
    });

    await verifyReportAccess(mapId, reportId, name, userApi, 'USER does not have write access', {
      status: 200,
      shouldBeInList: true,
      actions: { readOnly: true },
      restricted_read: createPayload.restricted_read,
      restricted_write: newRestrictedWrite,
    });

    const deleteRes = await technicianApi.delete(baseURL + `/maps/${mapId}/reports/${reportId}`);
    expect(deleteRes.status()).toBe(204);
  });

  test('Admin can create a RESTRICTED report when is not the map owner', async () => {
    const userApi = await newApiContext(ApiUser.TOOL1_USER);
    const technicianApi = await newApiContext(ApiUser.TOOL1_TECHNICIAN);
    const adminApi = await newApiContext(ApiUser.TOOL1_ADMIN);

    const mapFilter = [{ field: 'scope', op: 'eq', value: 'PUBLIC' }];
    const { layers, style_url } = await getMapWithLayers(adminApi, mapFilter);

    const createMapPayload = {
      name: `test-restricted-tech-${randSuffix()}`,
      description: 'string',
      scope: 'RESTRICTED',
      style_url,
      layers,
      plots: [],
      municipalities: [],
      restricted_read: [],
      restricted_write: ['scope.openid'],
    };

    const createMapRes = await technicianApi.post(baseURL + `/maps`, { data: createMapPayload });
    expect(createMapRes.status()).toBe(201);

    const createdMap = await createMapRes.json();
    const mapId = createdMap.id;
    expect(mapId, 'Map ID should be returned').toBeDefined();

    const reportName = `report-restricted-admin-${randSuffix()}`;

    const createReportPayload: any = {
      ...DEFAULT_REPORT_FIELDS,
      name: reportName,
      description: 'Report created by admin on a restricted map owned by technician',
      scope: 'RESTRICTED',
      layers: createdMap.layers.map((l: any) => l.layerId),
      plots: [],
      restricted_read: [],
      restricted_write: ['scope.openid'],
    };

    const createReportAdminRes = await adminApi.post(baseURL + `/maps/${mapId}/reports`, { data: createReportPayload });
    expect(createReportAdminRes.status()).toBe(201);

    const createReportTechnicianRes = await technicianApi.post(baseURL + `/maps/${mapId}/reports`, {
      data: { ...createReportPayload, name: createReportPayload.name + '-tech' },
    });
    expect(createReportTechnicianRes.status()).toBe(201);

    const createReportUserRes = await userApi.post(baseURL + `/maps/${mapId}/reports`, {
      data: { ...createReportPayload, name: createReportPayload.name + '-user' },
    });
    expect(createReportUserRes.status()).toBe(403);

    const deleteMapRes = await technicianApi.delete(baseURL + `/maps/${mapId}`);
    expect(deleteMapRes.status()).toBe(204);
  });
});
