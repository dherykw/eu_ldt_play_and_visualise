// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import {When, Then, Before} from "../support/hooks";
import {DataTable} from "playwright-bdd";
import {ExportPage} from "./pageObject/export.page";
import {abortResponses, blockResponses} from "../support/commonFunctions";
import {expect} from "@playwright/test";
import * as fs from 'fs';
import {fileURLToPath} from "url";
import {dirname} from "path";

// @ts-ignore
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export const exportPath = __dirname + '/../downloads/'

let exportPage: ExportPage;

Before(async ({page}) => {
    exportPage = new ExportPage(page);
});


Then(/^a form to export (map|plot) is displayed$/, async ({}, type:string) => {
    if (type === 'map')
        await expect(exportPage.mapForm).toBeVisible();
    else
        await expect(exportPage.plotForm).toBeVisible();
});

When(/^I export "([^"]*)" (Map|Plot)$/, async ({page, $tags}, formatRadioButton:string, type:string) => {
    await exportPage.selectRadioButton(formatRadioButton);
    let downloadPromise: any
    if (!$tags.includes('@errorCase')) {
        downloadPromise = page.waitForEvent('download');
    }
    await exportPage.clickButton('Export');
    let filename = `${type.toLowerCase()}.${formatRadioButton}`
    if (formatRadioButton === 'GeoJSON') {
        filename = 'GeoJSON.json'
    }
    if (!$tags.includes('@errorCase')) {
        const download = await downloadPromise;
        await download.saveAs(exportPath + filename);
    }
});
Then(/^I should get (map|plot|report) downloaded in "([^"]*)" format$/, async ({},type:string, format: string) => {
    let filename = `${type.toLowerCase()}.${format}`
    if (format === 'GeoJSON') {
        filename = 'GeoJSON.json'
    }
    fs.existsSync(exportPath + filename)
});

Then(/^export is unavailable$/, async ({page}) => {
    await abortResponses(page, /export/)
});
When(/^I set export details with:$/, async ({}, data: DataTable) => {
    await exportPage.setExportDetails(data.hashes()[0]);
});

Then(/^a form to export map as data file is displayed$/, async () => {
    await expect(exportPage.mapForm).toBeVisible();
    await expect(exportPage.mapForm).toContainText('GeoJSON');
});
Then(/^export data file is unavailable$/, async ({page}) => {
    await blockResponses(page, /\/data$/)
});
