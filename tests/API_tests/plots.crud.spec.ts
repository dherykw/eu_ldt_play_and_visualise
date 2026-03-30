// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { test, expect } from '@playwright/test';
import { baseURL, newApiContext } from './utils/apiClient';

const DEFAULT_PLOT_CONFIGURATION = {
  values: ['CHANGED', 'CAPIN'],
  barStyle: 'HORIZONTAL',
  categories: 'CITYALT',
  xAxisTitle: 'X Title',
  yAxisTitle: 'Y Title',
};

function randSuffix() {
  return Math.random().toString(36).slice(2, 8);
}

test.describe('Plots CRUD', () => {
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

    const duplicatePlotRes = await api.post(baseURL + `/dataLayers/${dataLayerId}/plots`, { data: createPlotPayload });

    const createdPlot = await createPlotRes.json();
    const plotId = createdPlot?.data?.id || createdPlot?.id || createdPlot?.plotId || createdPlot?.plot?.id;
    expect(plotId, 'Plot ID should be returned').toBeDefined();

    const updatePlotRes = await api.put(baseURL + `/dataLayers/${dataLayerId}/plots/${plotId}`, {
      data: {
        ...createPlotPayload,
        name: `${plotName}-updated`,
        configuration: {
          ...createPlotPayload.configuration,
          xAxisTitle: 'Updated X Title',
          yAxisTitle: 'Updated Y Title',
        },
      },
    });
    expect(updatePlotRes.status()).toBe(200);
    const deletePlotRes = await api.delete(baseURL + `/dataLayers/${dataLayerId}/plots/${plotId}`);
    expect(deletePlotRes.status()).toBe(204);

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
