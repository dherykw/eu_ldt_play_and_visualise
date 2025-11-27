// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import {When, Then, Before} from "../support/hooks";
import {DataTable} from "playwright-bdd";
import {ExportPage} from "./pageObject/export.page";
import {blockResponses} from "../support/commonFunctions";
import {expect} from "@playwright/test";
import * as fs from 'fs';
import {fileURLToPath} from "url";
import {dirname} from "path";

// @ts-ignore
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const exportPath = __dirname + '/../downloads/'

let exportPage: ExportPage;

Before(async ({page}) => {
    exportPage = new ExportPage(page);
});


Then(/^a form to export map is displayed$/, async () => {
    await expect(exportPage.form).toBeVisible();
});

When(/^I export "([^"]*)" Map$/, async ({page, $tags}, formatRadioButton) => {
    await exportPage.selectRadioButton(formatRadioButton);
    let downloadPromise: any
    if (!$tags.includes('@errorCase')) {
        downloadPromise = page.waitForEvent('download');
    }
    await exportPage.clickButton('Export');
    let filename = `map.${formatRadioButton}`
    if (formatRadioButton === 'GeoJSON') {
        filename = 'GeoJSON.json'
    }
    if (!$tags.includes('@errorCase')) {
        const download = await downloadPromise;
        await download.saveAs(exportPath + filename);
    }
});
Then(/^I should get map downloaded in "([^"]*)" format$/, async ({}, format: string) => {
    let filename = `map.${format}`
    if (format === 'GeoJSON') {
        filename = 'GeoJSON.json'
    }
    fs.existsSync(exportPath + filename)
});

Then(/^export is unavailable$/, async ({page}) => {
    await blockResponses(page, /image\?exportData/)
});
When(/^I set export details with:$/, async ({}, data: DataTable) => {
    await exportPage.setExportDetails(data.hashes()[0]);
});

Then(/^a form to export map as data file is displayed$/, async () => {
    await expect(exportPage.form).toBeVisible();
    await expect(exportPage.form).toContainText('GeoJSON');
});
Then(/^export data file is unavailable$/, async ({page}) => {
    await blockResponses(page, /\/data$/)
});
