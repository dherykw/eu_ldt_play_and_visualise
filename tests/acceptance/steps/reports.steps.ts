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
// import {blockEditing, blockResponses} from "../support/commonFunctions";
import {ReportsPage} from "./pageObject/reports.page";



let reportsPage: ReportsPage

Before(async ({page}) => {
    reportsPage = new ReportsPage(page);
});

Then('a form to add a new report is displayed', async ({page, $tags}) => {
    await expect(reportsPage.reportsForm).toBeVisible()
    if ($tags.includes("@axe")) {
        await page.waitForLoadState('networkidle')
        const violations = await checkAccessibility(page);
        expect.soft(violations)
            .toHaveLength(0);
    }
});

When(/^I fill general report details:$/, async ({}, data: DataTable) => {
    await reportsPage.fillReportDetails(data.hashes()[0])
});

Then('the new report {string} is( not) listed in available reports', async ({$step}, name) => {
    await reportsPage.verifyItemIsInList(name, !$step.title.includes(" not"));
});

When(/^reports are unavailable$/, async ({}) => {
    throw new Error('NOT IMPLEMENTED')

});

When(/^reports delete is unavailable$/, async ({}) => {
    throw new Error('NOT IMPLEMENTED')

});

When(/^I add (layers|plots) in report with:$/, async ({}, dataType: string, data: DataTable) => {
    await reportsPage.addPlotOrLayer(dataType, data.hashes())
});
