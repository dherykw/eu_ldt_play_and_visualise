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
        if (data.Name !== undefined) {
            if (data.Name === '') {
                await this.page.getByRole('textbox', {name: 'Name'}).clear();
                await this.page.getByRole('textbox', {name: 'Name'}).press('Tab');
            } else await this.page.getByRole('textbox', {name: 'Name'}).fill(data.Name);
        }
        if (data.Description !== undefined) {
            if (data.Description === '') {
                await this.page.getByRole('textbox', {name: 'Description'}).clear();
                await this.page.getByRole('textbox', {name: 'Description'}).press('Tab');
            } else await this.page.getByRole('textbox', {name: 'Description'}).fill(data.Description);
        }
        if (data['Scope'] !== undefined) {
            await this.page.getByRole('radio', {name: data['Scope']}).check();
        }
    }

    async addPlotOrLayer(dataType: string, data: any[]) {
        if (data.length === 0) return;
        await this.page.getByRole('combobox', {name: dataType}).click()
        for (const row of data) {
            if (row.Name !== '') await this.page.getByRole('option', {name: row.Name}).click();
        }
    }

    async setFrequency(data: any[]) {
        const frequencyObject = Object.fromEntries(data)
        await this.page.getByRole('radio', {name: frequencyObject.Frequency}).check();
        if (frequencyObject['Start Date'] !== undefined && frequencyObject['Start Date'] !== '') {
            const adding = frequencyObject['Start Date'] === 'Tomorrow' ? 1 : 0;
            const day = String((new Date()).getDate() + adding)
            await this.page.getByRole('button', {name: 'Choose date'}).click()
            await this.page.getByRole('gridcell', {name: day, exact: true}).click()
        }
        if (frequencyObject.Time !== undefined && frequencyObject.Time !== '') {
            const time = String((new Date()).getHours() + 1);
            await this.page.getByRole('button', {name: 'Choose time'}).click()
            await this.page.getByRole('option', {name: `${time} hours`, exact: true}).click()
            await this.page.getByRole('dialog').getByRole('button', {name: 'OK'}).click();
        }


    }

}

// await page.getByRole('button', { name: 'Choose date' }).click();
// await page.getByRole('gridcell', { name: '2', exact: true }).click();
// await page.getByRole('button', { name: 'Choose time' }).click();
// await page.getByRole('option', { name: '9 hours', exact: true }).click();
// await page.getByRole('option', { name: '10 minutes' }).click();
// await page.getByRole('button', { name: 'OK' }).click();
