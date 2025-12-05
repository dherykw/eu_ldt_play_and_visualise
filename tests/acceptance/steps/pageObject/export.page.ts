// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import {Locator, Page} from "@playwright/test";
import {CommonPage} from "./common.page";
import {extractNumbers} from "../../support/commonFunctions";


export class ExportPage extends CommonPage {
    readonly mapForm: Locator;
    readonly plotForm: Locator;


    constructor(page: Page) {
        super(page);
        this.mapForm = page.locator('#map-export-form');
        this.plotForm = page.getByTestId('plot-export-form');
    }

    async setExportDetails(data: any) {
        if (data.scale) {
            await this.page.getByRole('group', {name: 'Scale'}).getByRole('radio', {name: data.scale}).check();
        }
        if (data.ratio) {
            if (data.ratio.startsWith('Free')) {
                await this.page.getByRole('group', {name: 'Ratio'}).getByRole('radio', {name: 'Free'}).check();
                const numbers = extractNumbers(data.ratio)
                if (numbers.length > 0) {
                    await this.page.getByRole('spinbutton', {name: 'Height'}).fill(String(numbers[0]));
                    if (numbers.length === 2) await this.page.getByRole('spinbutton', {name: 'Width'}).fill(String(numbers[1]));
                }
            } else {
                await this.page.getByRole('group', {name: 'Ratio'}).getByRole('radio', {name: data.ratio}).check();
            }
        }
        if (data.legend !== undefined) {
            if (data.legend === 'no' || String(data.legend) === 'false') await this.page.getByRole('checkbox', {name: 'Add legend on map'}).uncheck();
            if (data.legend === 'yes' || String(data.legend) === 'true') await this.page.getByRole('checkbox', {name: 'Add legend on map'}).check();
        }
    }

}
