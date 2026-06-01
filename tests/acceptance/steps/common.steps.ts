// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import { Given, When, Then, Before } from '../support/hooks';
import { CommonPage } from './pageObject/common.page';
import { expect } from '@playwright/test';
import { blockResponses, mockGetTools, checkAxeIfTagged } from '../support/commonFunctions';
import { DataTable } from 'playwright-bdd';

let commonPage: CommonPage;

Before(async ({ page }) => {
  commonPage = new CommonPage(page);
});

Given('I am redirected to error page', async ({ page, $tags, browser }) => {
  await commonPage.errorPageDisplayed();
  await checkAxeIfTagged(page, { tags: $tags, browserName: browser.browserType().name() });
});

Then('no permission error appear', async ({}) => {
  await commonPage.noPermissionAppear();
});

When('I click {string} button', async ({}, name: string) => {
  await commonPage.clickButton(name);
});
When('I click {string} button in dialog', async ({}, name: string) => {
  await commonPage.clickButtonInDialog(name);
});

Then('{string} message is( not) displayed', async ({ page, $tags, $step, browser }, message: string) => {
  await page.waitForLoadState('networkidle');
  if ($step.title.includes('not')) {
    let retry = 0;
    while (!(await commonPage.alertDialog.isVisible()) && retry < 5) {
      await page.waitForTimeout(1000);
      retry++;
    }
    await page.waitForLoadState('networkidle');
    await commonPage.alertDisplayed('success', message, false);
  } else {
    await commonPage.alertDisplayed('success', message, true);
  }
  await checkAxeIfTagged(page, { tags: $tags, browserName: browser.browserType().name() });
});

Then('error message {string} appear', async ({}, message: string) => {
  await commonPage.errorMessageCheck(message);
});

Then('error alert message {string} appear', async ({}, message: string) => {
  await commonPage.alertDisplayed('error', message, true);
});

Then('error message {string} appear for (required )field', async ({ page, $tags, browser }, message: string) => {
  await commonPage.errorMessageUnderFieldAppear(message);
  await checkAxeIfTagged(page, { tags: $tags, browserName: browser.browserType().name() });
});

Then('warning message {string} appear', async ({}, message: string) => {
  await commonPage.alertDisplayed('warning', message, true);
});

Then('warning dialog {string} appear', async ({}, message: string) => {
  await commonPage.dialogDisplayed(message, true);
});

Then('I can see delete dialog', async ({ page, $tags, browser }) => {
  await commonPage.dialogDisplayed('Delete ');
  await commonPage.dialogDisplayed('Are you sure you want to delete this ');
  await checkAxeIfTagged(page, { tags: $tags, browserName: browser.browserType().name() });
});

Then('I can see Cancel dialog', async ({}) => {
  await commonPage.dialogDisplayed('Discard changes');
});

Given('I close displayed dialog', async () => {
  await commonPage.closeAlertDialog();
});

Given('Mock response from getTools with (no )applications', async ({ page, $step }) => {
  if ($step.title.includes(' no')) {
    await mockGetTools(page, false);
  } else {
    await mockGetTools(page, true);
  }
});

Then('I can see Confirmation dialog', async ({}) => {
  await commonPage.dialogDisplayed('Confirmation');
});

When('I click {string} menu item', async ({}, name: string) => {
  await commonPage.clickMenuItem(name);
});

When('I check {string} menu item is not visible', async ({}, name: string) => {
  await commonPage.checkIfMenuItemIsVisible(name, false);
});

Given('I open more {string} in table', async ({}, name: string) => {
  await commonPage.openMoreInTable(name);
});

Given('I set filter with {string}( with no check)', async ({ $step }, name) => {
  const skipCheck = $step.title.includes('with no check');
  await commonPage.setFilterWith(name, skipCheck);
});

Then(/^I can see "([^"]*)" information$/, async ({ page }, information: string) => {
  await expect(page.getByText(information)).toBeVisible();
});

Then(/^I can see "([^"]*)" header$/, async ({ page }, headerName: string) => {
  await expect(page.getByRole('heading', { name: headerName })).toBeVisible();
});

Then(/^I see button "([^"]*)" is (disabled|enabled)$/, async ({}, buttonName: string, isDiabled: string) => {
  await commonPage.buttonIsDisabled(commonPage.button(buttonName), isDiabled === 'disabled');
});

Given(/^requests for "([^"]*)" are blocked$/, async ({ page }, urlAddress: string) => {
  await blockResponses(page, new RegExp(urlAddress, 'i'));
});
Then(/^map error message "([^"]*)" appear$/, async ({ page, $tags, browser }, errorText: string) => {
  await expect(page.getByTestId('map-error')).toContainText(errorText);
  await checkAxeIfTagged(page, { tags: $tags, browserName: browser.browserType().name() });
});

Then(/^I should see success message$/, async ({}) => {
  await expect(commonPage.alertLocator('success').first()).toBeVisible({ timeout: 20000 });
});

Then(/^there are no permissions to geoLocation$/, async ({ page }) => {
  await page.context().clearPermissions();
  await page.context().grantPermissions([]);
});
Then(/^I can see table with (\d+) row$/, async ({ page }, numberOfRows: number) => {
  await expect(page.getByRole('row')).toHaveCount(numberOfRows + 1);
  await expect(page.getByRole('button', { name: 'download' })).toHaveCount(numberOfRows);
});
Then(/^I can see table headers:$/, async ({ page }, dataTable: DataTable) => {
  expect(await page.getByRole('columnheader').allTextContents()).toEqual(dataTable.raw()[0]);
});

Given(/^I wait for name to have value "([^"]*)"( in maps|)$/, async ({ page }, name: string, stepName: any) => {
  await expect(page.getByRole('textbox', { name: 'name' })).toHaveValue(name);
  await page.waitForTimeout(500);
});

Then(
  /^A "([^"]*)" dialog appears with "([^"]*)" and "([^"]*)"$/,
  async ({ page, $tags, browser }, title: string, cellValue1: string, cellValue2: string) => {
    await expect(page.getByRole('heading', { name: title })).toBeVisible();

    const row = page
      .getByRole('row')
      .filter({
        has: page.getByRole('cell', { name: cellValue1 }),
      })
      .filter({
        has: page.getByRole('cell', { name: cellValue2 }),
      });

    await expect(row).toBeVisible();
    await checkAxeIfTagged(page, { tags: $tags, browserName: browser.browserType().name() });
  }
);

Then(/^the "([^"]*)" button should( not|) be visible$/, async ({ page, $step }, buttonName: string) => {
  const button = page.getByRole('button', { name: buttonName });
  if ($step.title.includes(' not')) {
    await expect(button).not.toBeVisible();
  } else {
    await expect(button).toBeVisible();
  }
});
