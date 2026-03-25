// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import {When, Then, Before} from "../support/hooks";
import {checkAxeIfTagged} from "../support/commonFunctions";
import {MapsPage} from "./pageObject/maps.page";
import {DataLayerPage} from "./pageObject/dataLayer.page";
import {DataTable} from "playwright-bdd";
import {blockResponses, updateResponse} from "../support/commonFunctions";


let mapsPage: MapsPage
let dataLayerPage: DataLayerPage

Before(async ({page}) => {
    mapsPage = new MapsPage(page);
    dataLayerPage = new DataLayerPage(page);
});


Then('a form to add a new data layer is displayed', async ({page, $tags}) => {
    await dataLayerPage.dataLayerFormDisplayed()
    await checkAxeIfTagged(page, { tags: $tags, waitForNetworkIdle: true });
});

When(/^I fill required fields for data layer:$/, async ({}, dataLayerTable: DataTable) => {
    await dataLayerPage.fillDataLayerForm(dataLayerTable.hashes()[0])
});

When('I navigate to maps {string}', async ({}, name: string) => {
    await mapsPage.navigateToMapsSubpage(name)
});

When(/^maps data layer is unavailable$/, async ({page}) => {
    await blockResponses(page, /api\/dataLayers/)
});

When(/^maps data layer is empty$/, async ({page}) => {
    await updateResponse(page, /api\/dataLayers/, {
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([])
    })
});

When(/^maps are unavailable$/, async ({page}) => {
    await blockResponses(page, /api\/maps/)
});

When(/^maps visualisation is unavailable$/, async ({page}) => {
    await blockResponses(page, /api\/maps_visualisation/)
});

When(/^I (add|update) layer in map with:$/, async ({}, action: string, layerTable: DataTable) => {
    if (!await mapsPage.addLayerToMapButton.isVisible()) await mapsPage.layerPlotButtonLocator.click();
    if (action === 'add') await mapsPage.fillAddingLayerToMapForm(layerTable.hashes())
    if (action === 'update') await mapsPage.fillLayerForm(layerTable.hashes()[0])
});

When(/^layers in map are sorted as below:$/, async ({}, layerTable: DataTable) => {
    await mapsPage.checkSortedLayers(layerTable.hashes())
});

When('I move {string} layer on top', async ({}, name: string) => {
    await mapsPage.moveLayerToTop(name)
});
When(/^I add new Layer$/, async () => {
    await mapsPage.addLayerToMapButton.click()
});
