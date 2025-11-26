// SPDX-License-Identifier: EUPL-1.2
/*
* Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
* Authors:
*   Piotr Gajownik
*/
import {Locator, Page} from "@playwright/test";
import {CommonPage} from "./common.page";


export class ReportsPage extends CommonPage {
    readonly reportsForm: Locator;


    constructor(page: Page) {
        super(page);
        this.reportsForm = page.getByTestId("reports-form");

    }

    async fillReportDetails(data: any) {
        if (data.Name !== undefined) await this.page.getByRole('textbox', {name: 'Name'}).fill(data.Name);
        if (data.Description !== undefined) await this.page.getByRole('textbox', {name: 'Description'}).fill(data.Description);
        if (data['Scope'] !== undefined) {
            await this.page.getByRole('radio', {name: data['Scope']}).check();
        }
    }

    async addPlotOrLayer(dataType: string, data: any[]) {
        if(data.length === 0) return;
        await this.page.getByRole('combobox', { name: dataType }).click()
        for (const row of data) {
            await this.page.getByRole('option', {name: row.Name}).click();
        }
    }

}
