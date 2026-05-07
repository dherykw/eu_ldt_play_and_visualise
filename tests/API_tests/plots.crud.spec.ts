// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Avilés Carrión
 */
import { expect, request, test } from '@playwright/test';
import { baseURL, newApiContext } from './utils/apiClient';
import { getAssetData } from './utils/checkAssets';

const DEFAULT_PLOT_CONFIGURATION = {
  values: '["CHANGED","CAPIN"]',
  barStyle: 'HORIZONTAL',
  categories: 'CITYALT',
  xAxisTitle: 'X Title',
  yAxisTitle: 'Y Title',
};

function randSuffix() {
  return Math.random().toString(36).slice(2, 8);
}

async function getDataLayerIdForPinkie(api: any) {
  const filters = [{ field: 'name', op: 'eq', value: 'Pinkie' }];
  const getDataLayersRes = await api.get(
    baseURL + `/dataLayers?filters=${encodeURIComponent(JSON.stringify(filters))}`
  );
  expect(getDataLayersRes.status()).toBe(200);

  const dataLayersData = await getDataLayersRes.json();
  const dataLayers = dataLayersData?.data || dataLayersData?.dataLayers || dataLayersData;
  expect(dataLayers.length, 'Should find Pinkie dataLayer').toBe(1);

  return dataLayers[0].id;
}

async function createAndDeletePlot(
  api: any,
  dataLayerId: string,
  plotType: string,
  configuration: Record<string, string>
) {
  const plotName = `test-${plotType.toLowerCase()}-${randSuffix()}`;
  const payload = { name: plotName, plotType, configuration };

  const createRes = await api.post(
    baseURL + `/dataLayers/${dataLayerId}/plots`,
    { data: payload }
  );
  expect(createRes.status(), `POST ${plotType} should return 201`).toBe(201);

  const created = await createRes.json();
  const plotId = created?.id;
  expect(plotId, `${plotType} plot ID should be returned`).toBeDefined();
  expect(created.plotType).toBe(plotType);
  expect(created.name).toBe(plotName);

  const getPlotResUser = await api.get(baseURL + `/dataLayers/${dataLayerId}/plots/${plotId}`);
  expect(getPlotResUser.status(), 'Authenticated user should have access to the plot').toBe(200);

  const exportPlotImageResUser = await api.get(baseURL + `/dataLayers/${dataLayerId}/plots/${plotId}/export/image?format=png&width=800&height=600`);
  expect(exportPlotImageResUser.status(), 'Authenticated user should have access to export plot as image').toBe(200);

  const exportDataPlotResUser = await api.get(baseURL + `/dataLayers/${dataLayerId}/plots/${plotId}/export?format=json`);
  expect(exportDataPlotResUser.status(), 'Authenticated user should have access to export plot data').toBe(200);

  const anonApi = await request.newContext({ baseURL });
  const getPlotResAnon = await anonApi.get(baseURL + `/dataLayers/${dataLayerId}/plots/${plotId}`);
  expect(getPlotResAnon.status(), 'Anonymous user should not have access to the plot').toBe(403);

  const exportPlotImageResAnon = await anonApi.get(baseURL + `/dataLayers/${dataLayerId}/plots/${plotId}/export/image?format=png&width=800&height=600`);
  expect(exportPlotImageResAnon.status(), 'Anonymous user should not have access to export plot as image').toBe(403);

  const exportDataPlotResAnon = await anonApi.get(baseURL + `/dataLayers/${dataLayerId}/plots/${plotId}/export?format=json`);
  expect(exportDataPlotResAnon.status(), 'Anonymous user should not have access to export plot data').toBe(403);

  const deleteRes = await api.delete(
    baseURL + `/dataLayers/${dataLayerId}/plots/${plotId}`
  );
  expect(deleteRes.status(), `DELETE ${plotType} should return 204`).toBe(204);
}

test.describe('Plots CRUD', () => {
  test('POST -> PUT -> DELETE', async () => {
    const api = await newApiContext();
    const plotName = `test-plot-${randSuffix()}`;

    const dataLayerId = await getDataLayerIdForPinkie(api);

    const createPlotPayload: any = {
      name: plotName,
      plotType: 'BAR_DIAGRAM',
      configuration: DEFAULT_PLOT_CONFIGURATION,
    };

    const createPlotRes = await api.post(baseURL + `/dataLayers/${dataLayerId}/plots`, { data: createPlotPayload });
    expect(createPlotRes.status()).toBe(201);

    const createdPlot = await createPlotRes.json();
    const plotId = createdPlot?.data?.id || createdPlot?.id || createdPlot?.plotId || createdPlot?.plot?.id;
    expect(plotId, 'Plot ID should be returned').toBeDefined();

    const createAssetData = await getAssetData(api, baseURL, plotId);
    expect(createAssetData).toStrictEqual({
      name: plotName,
      type: 'Plot',
      deleted: false,
      lineage: [{ asset_id: dataLayerId, relation: 'CHILD' }],
      changes: ['CREATE'],
    });

    const createRelatedParent = await getAssetData(api, baseURL, dataLayerId);
    const createRelatedLineage = createRelatedParent.lineage.filter((l: { asset_id: string; }) => l.asset_id === plotId);
    expect(createRelatedLineage).toStrictEqual([{ asset_id: plotId, relation: 'PARENT' }]);

    const duplicatePlotRes = await api.post(baseURL + `/dataLayers/${dataLayerId}/plots`, { data: createPlotPayload });

    const newName = `updated-${plotName}`;
    const updatePlotRes = await api.put(baseURL + `/dataLayers/${dataLayerId}/plots/${plotId}`, {
      data: {
        ...createPlotPayload,
        name: newName,
        configuration: {
          ...createPlotPayload.configuration,
          xAxisTitle: 'Updated X Title',
          yAxisTitle: 'Updated Y Title',
        },
      },
    });
    expect(updatePlotRes.status()).toBe(200);

    const updateAssetData = await getAssetData(api, baseURL, plotId);
    expect(updateAssetData).toStrictEqual({
      name: newName,
      type: 'Plot',
      deleted: false,
      lineage: [{ asset_id: dataLayerId, relation: 'CHILD' }],
      changes: ['CREATE', 'UPDATE'],
    });

    const updateRelatedParent = await getAssetData(api, baseURL, dataLayerId);
    const updateRelatedLineage = updateRelatedParent.lineage.filter((l: { asset_id: string; }) => l.asset_id === plotId);
    expect(updateRelatedLineage).toStrictEqual([{ asset_id: plotId, relation: 'PARENT' }]);

    const getPlotResUser = await api.get(baseURL + `/dataLayers/${dataLayerId}/plots/${plotId}`);
    expect(getPlotResUser.status()).toBe(200);

    const anonApi = await request.newContext({ baseURL });
    const getPlotResAnon = await anonApi.get(baseURL + `/dataLayers/${dataLayerId}/plots/${plotId}`);
    expect(getPlotResAnon.status(), 'Anonymous user should not have access to the plot').toBe(403);

    const deletePlotRes = await api.delete(baseURL + `/dataLayers/${dataLayerId}/plots/${plotId}`);
    expect(deletePlotRes.status()).toBe(204);

    const deleteAssetData = await getAssetData(api, baseURL, plotId);
    expect(deleteAssetData).toStrictEqual({
      name: newName,
      type: 'Plot',
      deleted: true,
      lineage: [{ asset_id: dataLayerId, relation: 'CHILD' }],
      changes: ['CREATE', 'UPDATE', 'DELETE'],
    });

    const deleteRelatedParent = await getAssetData(api, baseURL, dataLayerId);
    const deleteRelatedLineage = deleteRelatedParent.lineage.filter((l: { asset_id: string; }) => l.asset_id === plotId);
    expect(deleteRelatedLineage).toStrictEqual([]);

    expect(duplicatePlotRes.status(), 'Resource with same name should not be created.').toBe(409);
  });

  test('PUT should return 409 when updating with an existing name', async () => {
    const api = await newApiContext();

    const dataLayerId = await getDataLayerIdForPinkie(api);

    const plot1Name = `test-plot-1-${randSuffix()}`;
    const plot2Name = `test-plot-2-${randSuffix()}`;

    const createPlot1Payload: any = {
      name: plot1Name,
      plotType: 'BAR_DIAGRAM',
      configuration: DEFAULT_PLOT_CONFIGURATION,
    };

    const createPlot2Payload: any = {
      name: plot2Name,
      plotType: 'BAR_DIAGRAM',
      configuration: DEFAULT_PLOT_CONFIGURATION,
    };

    const createPlot1Res = await api.post(baseURL + `/dataLayers/${dataLayerId}/plots`, { data: createPlot1Payload });
    expect(createPlot1Res.status()).toBe(201);
    const plot1Id = (await createPlot1Res.json()).id;

    const createPlot2Res = await api.post(baseURL + `/dataLayers/${dataLayerId}/plots`, { data: createPlot2Payload });
    expect(createPlot2Res.status()).toBe(201);
    const plot2Id = (await createPlot2Res.json()).id;

    const updateRes = await api.put(baseURL + `/dataLayers/${dataLayerId}/plots/${plot1Id}`, {
      data: {
        ...createPlot1Payload,
        name: plot2Name,
      },
    });

    await api.delete(baseURL + `/dataLayers/${dataLayerId}/plots/${plot1Id}`);
    await api.delete(baseURL + `/dataLayers/${dataLayerId}/plots/${plot2Id}`);

    expect(updateRes.status(), 'Resource with same name should not be updated.').toBe(409);
  });
});

test.describe('Plots creation by type', () => {
  test('POST BAR_DIAGRAM with valid configuration', async () => {
    const api = await newApiContext();
    const dataLayerId = await getDataLayerIdForPinkie(api);

    await createAndDeletePlot(api, dataLayerId, 'BAR_DIAGRAM', {
      categories: 'CITYALT',
      values: '["CHANGED","CAPIN"]',
      barStyle: 'VERTICAL',
      xAxisTitle: 'Categories',
      yAxisTitle: 'Values',
    });
  });

  test('POST PIE_CHART with valid configuration', async () => {
    const api = await newApiContext();
    const dataLayerId = await getDataLayerIdForPinkie(api);

    await createAndDeletePlot(api, dataLayerId, 'PIE_CHART', {
      categories: 'CITYALT',
      values: 'CHANGED',
    });
  });

  test('POST HISTOGRAM with valid configuration', async () => {
    const api = await newApiContext();
    const dataLayerId = await getDataLayerIdForPinkie(api);

    await createAndDeletePlot(api, dataLayerId, 'HISTOGRAM', {
      values: 'CHECKME',
      frequencyType: 'ABSOLUTE',
      histogramStyle: 'VERTICAL',
      interval: '5',
      minValue: '',
      maxValue: '',
      xAxisTitle: 'Bins',
      yAxisTitle: 'Frequency',
    });
  });

  test('POST SCATTERPLOT with valid configuration', async () => {
    const api = await newApiContext();
    const dataLayerId = await getDataLayerIdForPinkie(api);

    await createAndDeletePlot(api, dataLayerId, 'SCATTERPLOT', {
      xAxis: 'CHANGED',
      yAxis: 'CAPIN',
      xAxisTitle: 'X Values',
      yAxisTitle: 'Y Values',
    });
  });

  test('POST TIME_SERIES_PLOT with valid configuration', async () => {
    const api = await newApiContext();
    const dataLayerId = await getDataLayerIdForPinkie(api);

    await createAndDeletePlot(api, dataLayerId, 'TIME_SERIES_PLOT', {
      categories: 'CHANGED',
      values: '["CAPIN"]',
      xAxisTitle: 'Time',
      yAxisTitle: 'Values',
    });
  });

  test('POST BAR_DIAGRAM with invalid configuration should return 400', async () => {
    const api = await newApiContext();
    const dataLayerId = await getDataLayerIdForPinkie(api);
    const plotName = `test-invalid-bar-${randSuffix()}`;

    const res = await api.post(
      baseURL + `/dataLayers/${dataLayerId}/plots`,
      {
        data: {
          name: plotName,
          plotType: 'BAR_DIAGRAM',
          configuration: { xAxis: 'CHANGED', yAxis: 'CAPIN' },
        },
      }
    );
    expect(res.status(), 'Invalid BAR_DIAGRAM config should be rejected').toBe(400);
  });

  test('POST PIE_CHART with invalid configuration should return 400', async () => {
    const api = await newApiContext();
    const dataLayerId = await getDataLayerIdForPinkie(api);
    const plotName = `test-invalid-pie-${randSuffix()}`;

    const res = await api.post(
      baseURL + `/dataLayers/${dataLayerId}/plots`,
      {
        data: {
          name: plotName,
          plotType: 'PIE_CHART',
          configuration: { barStyle: 'VERTICAL', xAxisTitle: 'X', yAxisTitle: 'Y' },
        },
      }
    );
    expect(res.status(), 'Invalid PIE_CHART config should be rejected').toBe(400);
  });

  test('POST HISTOGRAM with invalid configuration should return 400', async () => {
    const api = await newApiContext();
    const dataLayerId = await getDataLayerIdForPinkie(api);
    const plotName = `test-invalid-hist-${randSuffix()}`;

    const res = await api.post(
      baseURL + `/dataLayers/${dataLayerId}/plots`,
      {
        data: {
          name: plotName,
          plotType: 'HISTOGRAM',
          configuration: { categories: 'CITYALT', values: 'CHANGED' },
        },
      }
    );
    expect(res.status(), 'Invalid HISTOGRAM config should be rejected').toBe(400);
  });

  test('POST SCATTERPLOT with invalid configuration should return 400', async () => {
    const api = await newApiContext();
    const dataLayerId = await getDataLayerIdForPinkie(api);
    const plotName = `test-invalid-scat-${randSuffix()}`;

    const res = await api.post(
      baseURL + `/dataLayers/${dataLayerId}/plots`,
      {
        data: {
          name: plotName,
          plotType: 'SCATTERPLOT',
          configuration: { categories: 'CITYALT', values: 'CHANGED', barStyle: 'VERTICAL' },
        },
      }
    );
    expect(res.status(), 'Invalid SCATTERPLOT config should be rejected').toBe(400);
  });

  test('POST TIME_SERIES_PLOT with invalid configuration should return 400', async () => {
    const api = await newApiContext();
    const dataLayerId = await getDataLayerIdForPinkie(api);
    const plotName = `test-invalid-ts-${randSuffix()}`;

    const res = await api.post(
      baseURL + `/dataLayers/${dataLayerId}/plots`,
      {
        data: {
          name: plotName,
          plotType: 'TIME_SERIES_PLOT',
          configuration: { xAxis: 'X', yAxis: 'Y' },
        },
      }
    );
    expect(res.status(), 'Invalid TIME_SERIES_PLOT config should be rejected').toBe(400);
  });
});
