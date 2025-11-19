// SPDX-License-Identifier: EUPL-1.2
/*
* Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
* Authors:
*   Piotr Gajownik
*/
import {expect, Locator, Page} from "@playwright/test";
import {CommonPage} from "./common.page";



export class ReportsPage extends CommonPage {
    readonly reportsForm: Locator;


    constructor(page: Page) {
        super(page);
        this.reportsForm = page.getByTestId("report-form");

    }

    async fillReportDetails(data: any) {
        if (data.Name !== undefined) await this.page.getByRole('textbox', {name: 'Name'}).fill(data.Name);
        if (data['Select layers'] !== undefined) {
            await this.page.getByRole('combobox', {name: 'Select layers'}).click();
            if (data['Select layers'] === '') {
                if (await this.clearButton('Select layers').isVisible()) {
                    await this.clearButton('Select layers').click();
                } else {
                    await this.page.getByRole('combobox', {name: 'Select layers'}).press('Tab');
                }
            } else {
                await this.page.getByRole('option', {name: data['Select layers'], exact: true}).click();
            }
        }
    }

}
