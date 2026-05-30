// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import {Locator, Page, expect} from "@playwright/test";
import {CommonPage, UI_REQ_LABEL_SUFFIX} from "./common.page";

const UI = {
    DATA_LAYER_FORM_TESTID: "data-layer-form",
    NAME_LABEL: "Name" + UI_REQ_LABEL_SUFFIX,
    DATA_SOURCE_LABEL: "Data Source" + UI_REQ_LABEL_SUFFIX,
    TYPE_LABEL: "Type" + UI_REQ_LABEL_SUFFIX,
    SCHEDULED_INTERVAL_LABEL: "Scheduled Interval (minutes)" + UI_REQ_LABEL_SUFFIX,
} as const;

export class DataLayerPage extends CommonPage {
    readonly dataLayerForm: Locator;

    constructor(page: Page) {
        super(page);
        this.dataLayerForm = page.getByTestId(UI.DATA_LAYER_FORM_TESTID);
    }

    async dataLayerFormDisplayed() {
        await expect(this.dataLayerForm)
            .toBeVisible();
    }

    async fillDataLayerForm(data: any) {
        if (data.Name !== undefined) {
            await this.page.getByRole('textbox', {name: UI.NAME_LABEL}).fill(data.Name);
            await this.page.keyboard.press('Tab');
            if (data.Name !== '') {
                await this.page.waitForResponse(
                    response => response.url().includes('name') && response.status() === 200,
                    { timeout: 3000 }
                ).catch(() => {});
            }
        }
        
        if (data['Data Layer Type'] !== undefined) {
            await this.page.getByRole('combobox', {name: UI.TYPE_LABEL}).click();
            await this.page.getByRole('option', {name: data['Data Layer Type']}).click();
        }
        
        if (data['Data Source'] !== undefined) {
            await this.page.getByRole('combobox', {name: UI.DATA_SOURCE_LABEL}).click();
            if (data['Data Source'] === '') {
                const clearBtn = this.clearButton(UI.DATA_SOURCE_LABEL);
                if (await clearBtn.isVisible()) {
                    await clearBtn.click();
                } else {
                    await this.page.keyboard.press('Tab');
                }
            } else {
                await this.page.getByRole('combobox', {name: UI.DATA_SOURCE_LABEL}).fill(data['Data Source']);
                await this.page.getByRole('option', {name: data['Data Source'], exact: true}).click();
            }
        }
        
        if (data['Interval'] !== undefined && data['Interval'] !== '') {
            await this.spinButtonLocator(UI.SCHEDULED_INTERVAL_LABEL).fill(data['Interval']);
        } else {
            const spinButton = this.spinButtonLocator(UI.SCHEDULED_INTERVAL_LABEL);
            if (await spinButton.isVisible()) {
                await spinButton.click();
                await this.page.keyboard.press('Tab');
            }
        }
    }
}
