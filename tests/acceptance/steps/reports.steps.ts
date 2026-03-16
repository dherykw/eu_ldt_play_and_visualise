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
import {ReportsPage} from "./pageObject/reports.page";
import {blockEditing, blockResponses} from "../support/commonFunctions";
import {exportPath} from "./export.steps";

let reportsPage: ReportsPage

Before(async ({page}) => {
    reportsPage = new ReportsPage(page);
});

Then('a form to add a new report is displayed', async ({page, $tags}) => {
    await expect(reportsPage.reportsForm).toBeVisible()
    if ($tags.includes("@axe")) {
        await page.waitForLoadState('networkidle')
        const violations = await checkAccessibility(page);
        // Remove non reproducible violations
        const filtered = violations.map(v => ({
            ...v,
            nodes: v.nodes.filter(n => !n.any?.some(a => a.data?.fgColor === '#a2a2a2'))
        })).filter(v => v.nodes.length > 0);
        expect.soft(filtered)
            .toHaveLength(0);
    }
});

When(/^I fill general report details:$/, async ({page}, data: DataTable) => {
    await page.waitForLoadState('networkidle')
    await reportsPage.fillReportDetails(data.hashes()[0])
});

Then('the new report {string} is( not) listed in available reports', async ({$step}, name) => {
    await reportsPage.verifyItemIsInList(name, !$step.title.includes(" not"));
});

When(/^reports are unavailable$/, async ({page}) => {
    await blockResponses(page, /\/reports/)
});

When(/^reports delete is unavailable$/, async ({}) => {
    throw new Error('NOT IMPLEMENTED')

});

When(/^I add (layers|plots) in report with:$/, async ({}, dataType: string, data: DataTable) => {
    await reportsPage.addPlotOrLayer(dataType, data.hashes())
});

When(/^I set frequency to:$/, async ({}, data: DataTable) => {
    await reportsPage.setFrequency(data.raw())
});
When(/^I wait for (\d+) seconds$/, async ({page}, timeInSeconds: number) => {
    await page.waitForTimeout(timeInSeconds * 1000)
});
When(/^I click download instance from row (\d+)$/, async ({page, $tags}, numberOfRow: number) => {
    expect(await page.getByRole('row').count()).toBeGreaterThan(1)
    let downloadPromise: any
    if (!$tags.includes('@errorCase')) {
        downloadPromise = page.waitForEvent('download');
    }
    await reportsPage.downloadReportFromRow(numberOfRow)
    if (!$tags.includes('@errorCase')) {
        const download = await downloadPromise;
        await download.saveAs(exportPath + 'report.pdf');
    }

});
When(/^edit reports are unavailable$/, async ({page}) => {
    await blockEditing(page, /\/reports/)
});
Then(/^there are visible report (layers|plots|details-table)$/, async ({}, listsName: 'layers' | 'plots' | 'details-table') => {
    await reportsPage.verifyReportContainsTable(listsName)
});
