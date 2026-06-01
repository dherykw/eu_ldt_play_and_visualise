// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import { When, Then, Before, Given } from '../support/hooks';
import { checkAxeIfTagged, createRegexString } from '../support/commonFunctions';
import { MapsPage } from './pageObject/maps.page';
import { DataTable } from 'playwright-bdd';
import { expect } from '@playwright/test';

let mapsPage: MapsPage;

Before(async ({ page }) => {
  mapsPage = new MapsPage(page);
});

Then('a form to add a new map visualisation is displayed', async ({ page, $tags }) => {
  await mapsPage.mapVisualisationFormDisplayed();
  await checkAxeIfTagged(page, { tags: $tags, waitForNetworkIdle: true });
});

When(/^I fill maps visualisation form with:$/, async ({}, visualisationTable: DataTable) => {
  const tableData = visualisationTable.hashes()[0];
  await mapsPage.fillMapVisualisationForm(createRegexString(tableData));
});

Given('I open more {string} in maps', async ({}, mapName: string) => {
  await mapsPage.openMoreInMaps(mapName);
});
Then('verify if {string} map contain image', async ({ browser }, mapName: string) => {
  //Visual verification for Firefox is only available in local machine, else there are issues with WebGL and generating maps
  if (browser.browserType().name() === 'firefox') {
    console.log('Skipping visual check for Firefox browser');
    return;
  }
  await mapsPage.visualCheckMapImage(mapName);
});
When(/^I open "([^"]*)" combo box$/, async ({}, comboBoxName: string) => {
  await mapsPage.openComboBoxWithName(comboBoxName);
});
Given(/^I click more in layer with name "([^"]*)"$/, async ({}, layerName: string) => {
  await mapsPage.clickMoreOnLayerItem(layerName);
});

Then('layer with name {string} is( not) visible in map layers list', async ({ $step }, layerName: string) => {
  let visible = true;
  if ($step.title.includes(' not')) {
    visible = false;
  }
  await mapsPage.isLayerVisibleInMapLayerList(layerName, visible);
});
When(/^I click Open on "([^"]*)" map$/, async ({ $tags, browser }, mapName: string) => {
  await mapsPage.openKanbanMapDetails(
    mapName,
    !$tags.includes('@errorCase') && browser.browserType().name() !== 'firefox'
  );
});

Then(/^I (can|can not) see maps:$/, async ({}, visible: string, visualisationTable: DataTable) => {
  await mapsPage.mapListVisible(visualisationTable.rows(), visible === 'can');
});

When(/^I click visibility on "([^"]*)" layer$/, async ({ page }, visibility: string, layerName: string) => {
  await page.waitForLoadState('load');
  await page.waitForTimeout(1000);
  await mapsPage.captureMapScreenshot();
  await mapsPage.clickVisibilityButton(layerName);
});

When('the map visualization should have changed', async () => {
  await mapsPage.waitForZoomToStartChanging();
  await mapsPage.waitForZoomToNotChange();
  await mapsPage.verifyMapHasChanged();
});

When('capture map image', async ({ page }) => {
  await mapsPage.waitForZoomToNotChange();
  await page.waitForTimeout(1000);
  await mapsPage.captureMapScreenshot();
});

Then(/^Map is displayed in view mode$/, async ({}) => {
  await mapsPage.mapDetailsAreVisible();
});

When(
  /^visibility icon display (hidden|show) value for "([^"]*)" layer$/,
  async ({}, visibility: string, layerName: string) => {
    await mapsPage.checkVisibilityButton({ layerName, visibility });
  }
);

Then(/^I should see maps in (compare view|2D view|3D view)$/, async ({}, viewMode: string) => {
  if (viewMode === 'compare view') await expect(mapsPage.mapCompareLocator).toHaveCount(2);
  else {
    await expect(mapsPage.mapLocator).toHaveCount(1);
    await expect(mapsPage.mapCompareLocator).not.toBeVisible();
    await expect(mapsPage.mapActionButtons(viewMode)).toBeVisible();
  }
});

Then('maps should( not) be same', async ({ $step, browser }) => {
  //Visual verification for Firefox is only available in local machine, else there are issues with WebGL and generating maps
  if (browser.browserType().name() === 'firefox') {
    console.log('Skipping visual check for Firefox browser');
    return;
  }
  await mapsPage.compareMapsAreSame($step.title.includes(' not'));
});
When(/^I click on "([^"]*)" in (left|right) map$/, async ({}, buttonName: string, leftOrRight: string) => {
  await mapsPage.compareClickButton(buttonName, leftOrRight);
});
When(/^I hide (\d+) layer$/, async ({ page }, layerRow: number) => {
  await page
    .getByRole('button', { name: 'Hide layer' })
    .nth(layerRow - 1)
    .click();
  await page.keyboard.press('Escape');
});

Then(
  /^I see button "([^"]*)" is (disabled|enabled) in maps actions$/,
  async ({}, buttonName: string, isDisabled: string) => {
    await mapsPage.buttonIsDisabled(mapsPage.mapActionButtons(buttonName), isDisabled === 'disabled');
  }
);
Then(/^I can see "([^"]*)" menu item$/, async ({}, menuItemName: string) => {
  await mapsPage.checkMenuItemIsVisible(menuItemName);
});
When(/^I click zoom (in|out) button in map$/, async ({}, zoomOption: string) => {
  await mapsPage.clickZoomButton(zoomOption);
});
When(/^I click zoom (in|out) button in map to maximum$/, async ({page}, zoomOption: string) => {
    while ((await mapsPage.zoomButton(zoomOption).isEnabled()) === true) {
        const beforeZoom = await mapsPage.mapZoomValue.textContent()
        await mapsPage.clickZoomButton(zoomOption);
        await page.waitForTimeout(1000);
        const afterZoom = await mapsPage.mapZoomValue.textContent()
        if (beforeZoom === afterZoom) {
            break;
        }
    }
});
Then(/^zoom is displaying "([^"]*)"$/, async ({}, zoomValue: string) => {
  await mapsPage.checkZoomValue(zoomValue);
});

When(/^I move map to the (left|right)$/, async ({}, direction: string) => {
  await mapsPage.moveMap(direction);
});

When(/^I move the map (up|down)$/, async ({}, direction: string) => {
  await mapsPage.moveMap(direction);
});

Given(/^I open (Layers|Plots) information$/, async ({}) => {
  await mapsPage.layerPlotButtonLocator.click();
});
When(/^I rotate map to the (left|right)$/, async ({}, direction: 'left' | 'right') => {
  await mapsPage.rotateMap(direction);
});
When(/^I pitch the map (up|down)$/, async ({}, direction: 'up' | 'down') => {
  await mapsPage.pitchMap(direction);
});
When(/^I add municipality "([^"]*)" to map$/, async ({}, minicipality: string) => {
  await mapsPage.addRemoveMunicipality('add', minicipality);
});
When(/^I remove municipality "([^"]*)" from map$/, async ({}, minicipality: string) => {
  await mapsPage.addRemoveMunicipality('remove', minicipality);
});
When(/^I clear municipality list$/, async ({ page }) => {
  await page.getByRole('combobox', { name: 'Municipalities' }).click();
  await mapsPage.clearButton('Municipalities').click();
});
When(/^I click on map positon x:(\d+) y:(\d+)$/, async ({}, positionX: number, positionY: number) => {
  await mapsPage.waitForZoomToNotChange();
  await mapsPage.clickMapPosition(positionX, positionY);
});

Then('I should (not )see map details', async ({ $step }) => {
  await mapsPage.checkMapDetails(!$step.title.includes('not'), true);
});

Then(/^I wait for zoom to (start|not) change$/, async ({ browserName }, action: string) => {
  if (browserName === 'firefox') return;
  if (action === 'start') await mapsPage.waitForZoomToStartChanging();
  else await mapsPage.waitForZoomToNotChange();
});

Then('I see Map summary details:', async ({}, dataTable: DataTable) => {
  await mapsPage.verifyMapSummaryDetails(dataTable.hashes()[0]);
  // From: acceptance/features/036_map_visualisation-interactive.feature:36:5
});

Then(
  /^I see Map summary - (Municipalities|DataLayers|Layers|Plots) details:$/,
  async ({}, dataType: 'Municipalities' | 'Data Layer' | 'Layers' | 'Plots', dataTable: DataTable) => {
    await mapsPage.verifyMapSummaryDetailsFor(dataTable.hashes(), dataType);
  }
);

When(
  /^I update coordinates with "([^"]*)" latitude and "([^"]*)" longitude$/,
  async ({ context }, latitude: string, longitude: string) => {
    await context.setGeolocation({ longitude: Number(longitude), latitude: Number(latitude) });
  }
);
Then(/^I should see (\d+) maps$/, async ({}, numberOfMaps:number) => {
  await mapsPage.verifyNumberOfMaps(numberOfMaps);
});

When(/^I navigate directly to embed URL for map "([^"]*)"$/, async ({ page }, mapName: string) => {
  await mapsPage.navigateToEmbedUrlForMap(mapName);
});

Then('the map is displayed in view mode', async ({}) => {
  await mapsPage.mapDetailsAreVisible();
});
