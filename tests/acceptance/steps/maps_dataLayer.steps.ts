import {When, Then, Before} from "../support/hooks";
import {checkAccessibility} from "../support/checkAccessibility";
import {MapsPage} from "./pageObject/maps.page";
import {DataTable} from "playwright-bdd";
import {expect} from "@playwright/test";
import {blockResponses, updateResponse} from "../support/commonFunctions";


let mapsPage: MapsPage

Before(async ({page}) => {
    mapsPage = new MapsPage(page);
});


Then('a form to add a new data layer is displayed', async ({page, $tags}) => {
    await mapsPage.dataLayerFormDisplayed()
    if ($tags.includes("@axe")) {
        await page.waitForLoadState('networkidle')
        // await page.waitForTimeout(500)
        const violations = await checkAccessibility(page);
        expect.soft(violations)
            .toHaveLength(0);
    }
});

When('I navigate to maps {string}', async ({}, name: string) => {
    await mapsPage.navigateToMapsSubpage(name)
});

When(/^I fill required fields for data layer:$/, async ({}, dataLayerTable: DataTable) => {
    await mapsPage.fillDataLayerForm(dataLayerTable.hashes()[0])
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
    if (!await mapsPage.addLayerToMapButton.isVisible()) await mapsPage.layerButtonLocator.click();
    if (action === 'add') await mapsPage.fillAddingLayerToMapForm(layerTable.hashes())
    if (action === 'update') await mapsPage.fillLayerForm(layerTable.hashes()[0])
});

When(/^layers in map are sorted as below:$/, async ({}, layerTable: DataTable) => {
    await mapsPage.checkSortedLayers(layerTable.hashes())
});

When('I move {string} layer on top', async ({}, name: string) => {
    await mapsPage.moveLayerToTop(name)
});
When(/^I add new Layer$/, async ({page}) => {
    await page.getByText('Add', {exact: true}).click()
});
