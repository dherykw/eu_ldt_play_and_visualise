// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Paez
 */
import { randomUUID } from 'crypto';
import { expect, type Page } from '@playwright/test';
import { Given, Then, When } from '../support/hooks';

const UCS_BATCH_RESPONSE = {
  data: {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [13.3776, 49.7384],
        },
        properties: {
          id: randomUUID(),
          name: 'Plzen',
        },
      },
    ],
  },
  errors: [],
  attribution: '',
  batch: {
    parameters: [
      {
        id: 'scenario',
        name: 'Scenario',
        type: 'string',
        unit: '',
        values: ['baseline', 'optimistic', 'pessimistic'],
      },
    ],
    executions: [
      {
        id: randomUUID(),
        parameters: [{ id: 'scenario', value: 'baseline' }],
      },
      {
        id: randomUUID(),
        parameters: [{ id: 'scenario', value: 'optimistic' }],
      },
      {
        id: randomUUID(),
        parameters: [{ id: 'scenario', value: 'pessimistic' }],
      },
    ],
  },
};

function getExecutionIdForScenario(value: string): string {
  const execution = UCS_BATCH_RESPONSE.batch.executions.find((batchExecution) =>
    batchExecution.parameters.some((parameter) => parameter.value === value)
  );

  if (!execution) {
    throw new Error(`No batch execution found for scenario "${value}"`);
  }

  return execution.id;
}

function getUcsBatchLayer(page: Page) {
  return page.getByTestId('maps-form-item').filter({ hasText: 'UCS Batch' });
}

Given('UCS batch response is mocked', async ({ page }) => {
  await page.route(/api\/dataLayers\/.*\/updateLayer\?type=geo.*/, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'text/event-stream',
      body: `data: ${JSON.stringify(UCS_BATCH_RESPONSE)}\n\ndata: ${JSON.stringify({ message: 'done' })}\n\n`,
    });
  });
});

Then('UCS batch layer shows batch icon', async ({ page }) => {
  await expect(getUcsBatchLayer(page).getByAltText('sliders')).toBeVisible();
});

Then('UCS batch layer controls are displayed', async ({ page }) => {
  const batchControlsButton = getUcsBatchLayer(page).getByRole('button', { name: 'Toggle batch' });
  await batchControlsButton.click();

  await expect(page.getByText(/Scenario:\s*baseline/)).toBeVisible();

  const slider = page.getByRole('slider');
  await expect(slider).toBeVisible();
  await expect(slider).toHaveAttribute('aria-valuemin', '0');
  await expect(slider).toHaveAttribute('aria-valuemax', '2');
  await expect(slider).toHaveAttribute('aria-valuenow', '0');
});

When(
  'I select the {string} UCS batch scenario',
  async ({ page }, value: string) => {
    const slider = page.getByRole('slider');
    const parameterValues = UCS_BATCH_RESPONSE.batch.parameters[0].values;
    const index = parameterValues.indexOf(value);
    const executionId = getExecutionIdForScenario(value);

    if (index === -1) {
      throw new Error(`Value "${value}" not found in batch parameters`);
    }

    const requestPromise = page.waitForRequest(
      (request) =>
        request.url().includes('/api/dataLayers/') && request.url().includes(`bid=${executionId}`)
    );

    await slider.fill(index.toString());
    await requestPromise;
  }
);

Then('the {string} UCS batch scenario is displayed', async ({ page }, value: string) => {
  await expect(page.getByText(new RegExp(`Scenario:\\s*${value}`))).toBeVisible();
});
