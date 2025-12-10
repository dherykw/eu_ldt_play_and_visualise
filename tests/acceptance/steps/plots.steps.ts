// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import {When, Then, Before} from "../support/hooks";
import {checkAccessibility} from "../support/checkAccessibility";
import {DataTable} from "playwright-bdd";
import {expect} from "@playwright/test";
import {blockEditing, blockResponses} from "../support/commonFunctions";
import {PlotsPage} from "./pageObject/plots.page";
import {MapsPage} from "./pageObject/maps.page";


let plotsPage: PlotsPage
let mapsPage: MapsPage

Before(async ({page}) => {
    plotsPage = new PlotsPage(page);
    mapsPage = new MapsPage(page);
});


Then('a form to add a new plot is displayed', async ({page, $tags}) => {
    await expect(plotsPage.plotsForm).toBeVisible()
    if ($tags.includes("@axe")) {
        await page.waitForLoadState('networkidle')
        const violations = await checkAccessibility(page);
        expect.soft(violations)
            .toHaveLength(0);
    }
});
When(/^I choose "([^"]*)" in plot type$/, async ({}, type: string) => {
    await plotsPage.selectPlotType(type)
});
Then(/^specific plot configuration options for "([^"]*)" are displayed$/, async ({}, type: string) => {
    await plotsPage.formForPlotType(type)
});
When(/^I fill general plot details:$/, async ({}, data: DataTable) => {
    await plotsPage.fillPlotDetails(data.hashes()[0])
    // throw new Error('Not Implemented')

});
When(/^I configure plot options:$/, async ({}, data: DataTable) => {
    await plotsPage.fillPlotOptions(data.hashes())
});
Then('the new plot {string} is( not) listed in available plots', async ({$step}, name) => {
    await plotsPage.verifyItemIsInList(name, !$step.title.includes(" not"));
});

When(/^plots are unavailable$/, async ({page}) => {
    await blockResponses(page, /\/plots/);
});

When(/^plots delete is unavailable$/, async ({page}) => {
    await blockEditing(page, /\/plots/, 'DELETE');
});

When(/^I (add|update) plots in map with:$/, async ({}, action: string, layerTable: DataTable) => {
    if (!await mapsPage.addPlotToMapButton.isVisible()) await mapsPage.layerPlotButtonLocator.click();
    if (action === 'add') await mapsPage.fillAddingPlotToMapForm(layerTable.hashes())
    if (action === 'update') await mapsPage.fillPlotForm(layerTable.hashes()[0])
});

When(/^plot icon is visible on map$/, async ({browserName}) => {
    if (browserName === 'firefox') return;
    await expect(plotsPage.plotIconLocator).toBeVisible();
});
When(/^I click on plot icon$/, async () => {
    await plotsPage.plotIconLocator.click();

});
Then(/^I can see plot details:$/, async ({}, listOfPlots: DataTable) => {
    await expect(plotsPage.plotDetailsLocator).toBeVisible();
    await plotsPage.verifyPlotsAreVisible(listOfPlots.hashes());
});

Then(/^I can see "([^"]*)" message$/, async ({page}, message: string) => {
    await expect(page.getByText(message)).toBeVisible();
});

When(/^I click download button for "([^"]*)" plot$/, async ({page}, name: string) => {
    await page.getByRole('button', {name: name}).getByRole('button').click();
});
