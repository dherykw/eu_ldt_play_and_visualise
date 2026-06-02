// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { When, Then, Before } from '../support/hooks';
import { CommonPage } from './pageObject/common.page';
import { DataTable } from 'playwright-bdd';
import { expect, Page } from '@playwright/test';

let commonPage: CommonPage;
let marketplaceFormData: Record<string, string>;

const MARKETPLACE_PUBLISH_BUTTON = 'Publish on MarketPlace';

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const marketplacePlotButton = (page: Page, plotName: string, buttonName: string) =>
  page
    .getByRole('heading', { name: new RegExp(`^${escapeRegExp(plotName)}\\b`) })
    .getByRole('button', { name: buttonName, exact: true });

Before(async ({ page }) => {
  commonPage = new CommonPage(page);
});

When(/^I fill marketplace form with:$/, async ({ page }, data: DataTable) => {
  const formData = data.hashes()[0];
  marketplaceFormData = formData;
  
  if (formData.Name) {
    await page.getByRole('textbox', { name: 'Name *' }).fill(formData.Name);
  }
  
  if (formData.Description) {
    await page.getByRole('textbox', { name: 'Description *' }).fill(formData.Description);
  }
  
  if (formData.Categories) {
    await page.getByRole('combobox', { name: 'Categories *' }).click();
    const options = page.getByRole('option');
    await options.first().waitFor({ state: 'visible' });
    
    const optionWithText = options.filter({ hasText: new RegExp(formData.Categories, 'i') }).first();
    await optionWithText.click();
    
    const selectedValue = await page.getByRole('combobox', { name: 'Categories *' }).inputValue();
    expect(selectedValue).toBeTruthy();
  }
  
  if (formData.Licence) {
    await page.getByRole('textbox', { name: 'Licence *' }).fill(formData.Licence);
  }
  
  if (formData.Price) {
    await page.getByRole('textbox', { name: 'Price' }).fill(formData.Price);
  }
});

Then('the marketplace {string} field contains the map name', async ({ page }) => {
  const nameField = page.getByRole('textbox', { name: 'Name *' });
  const value = await nameField.inputValue();
  expect(value).not.toBe('');
});

Then('the marketplace {string} field contains the map description', async ({ page }) => {
  const descField = page.getByRole('textbox', { name: 'Description *' });
  const value = await descField.inputValue();
  expect(value).not.toBe('');
});

When('I clear the marketplace {string} field', async ({ page }, fieldName: string) => {
  const field = page.getByRole('textbox', { name: `${fieldName} *` });
  await field.clear();
});

Then('error message {string} appears under {string} fields', async ({ page }, message: string, fields: string) => {
  const fieldNames = fields.split(',').map(f => f.trim());
  for (const fieldName of fieldNames) {
    const fieldInput = fieldName === 'Categories'
      ? page.getByRole('combobox', { name: `${fieldName} *` })
      : page.getByRole('textbox', { name: `${fieldName} *` });
    await expect(fieldInput).toBeVisible();

    const describedBy = await fieldInput.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();

    const helperText = await fieldInput.evaluate((input) => {
      const describedByIds = input.getAttribute('aria-describedby')?.split(/\s+/).filter(Boolean) ?? [];
      return describedByIds
        .map(id => document.getElementById(id)?.textContent?.trim() ?? '')
        .join('\n');
    });

    expect(helperText).toContain(message);
  }
});

Then('the publish request is called with correct data when clicking {string} button', async ({ page }, buttonName: string) => {
  await page.route('**/**/publish**', route => route.abort());

  const requestPromise = page.waitForRequest(request => {
    const url = new URL(request.url());
    return request.method() === 'POST' && /\/(maps|plots|instances)\/[^/]+\/publish$/.test(url.pathname);
  });

  await commonPage.clickButtonInDialog(buttonName);

  const request = await requestPromise;
  const payload = request.postDataJSON();

  expect(payload.name).toBe(marketplaceFormData.Name);
  expect(payload.description).toBe(marketplaceFormData.Description);
  expect(payload.categories).toBeTruthy();
  expect(payload.licence).toBe(marketplaceFormData.Licence);

  await page.unroute('**/**/publish**');
});

Then(/^the marketplace dialog is (displayed|closed)$/, async ({}, state: string) => {
  await commonPage.dialogDisplayed('Marketplace', state === 'displayed');
});

When(/^I publish "([^"]*)" plot to Marketplace$/, async ({ page }, plotName: string) => {
  await marketplacePlotButton(page, plotName, MARKETPLACE_PUBLISH_BUTTON).click();
});

When(/^I publish report instance from row (\d+) to Marketplace$/, async ({ page }, rowNumber: number) => {
  await page.getByRole('row').nth(rowNumber).getByRole('button', { name: 'publish', exact: true }).click();
});
