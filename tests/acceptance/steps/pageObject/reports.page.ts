// SPDX-License-Identifier: EUPL-1.2
/*
* Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
* Authors:
*   Piotr Gajownik
*   Fernando Navarro Páez
*/
import {Locator, Page, expect} from "@playwright/test";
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
            } else {
                await this.page.getByRole('textbox', {name: 'Name'}).fill(data.Name);
                await this.page.waitForResponse(response => response.url().includes('name') && response.status() === 200);                
            }
            await this.page.getByRole('textbox', {name: 'Name'}).press('Tab');
        }
        if (data.Description !== undefined) {
            if (data.Description === '') {
                await this.page.getByRole('textbox', {name: 'Description'}).clear();
            } else {
                await this.page.getByRole('textbox', {name: 'Description'}).fill(data.Description);
            }
            await this.page.getByRole('textbox', {name: 'Description'}).press('Tab');
        }
        if (data['Scope'] !== undefined) {
            const currentRadio = this.page.getByRole('radio', {name: data['Scope']});
            if (!await currentRadio.isChecked()) {
                await currentRadio.click();
            }
        }
    }

    async addPlotOrLayer(dataType: string, data: any[]) {
        await this.page.getByRole('combobox', {name: dataType}).click()
        if (data.length === 0 || data[0].Name === '') {
            await this.page.keyboard.press('Tab');
            return;
        }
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
            await this.page.getByRole('gridcell', {name: day, exact: true}).click({delay: 100})
            if (await this.page.getByRole('dialog').getByRole('button', {name: 'OK'}).isVisible()) await this.page.getByRole('dialog').getByRole('button', {name: 'OK'}).click()
            await this.page.keyboard.press('Tab');
        } else {
            await this.page.getByRole('button', {name: 'Choose date'}).click()
            await this.page.keyboard.press('Tab');
        }
        if (frequencyObject.Time !== undefined && frequencyObject.Time !== '') {
            const time = String((new Date()).getHours() + 1);
            await this.page.getByRole('button', {name: 'Choose time'}).click()
            await this.page.getByRole('option', {name: `${time} hours`, exact: true}).click()
            await this.page.getByRole('dialog').getByRole('button', {name: 'OK'}).click({delay: 100});
            await this.page.keyboard.press('Tab');
        }
    }

    async verifyReportContainsTable(listName: string) {
        await expect(this.page.getByTestId(`report-form-${listName}`)).toBeVisible();
    }

    async downloadReportFromRow(rowNumber: number) {
        await this.page.getByRole('button', { name: 'download' }).nth(rowNumber - 1).click();
    }
}
