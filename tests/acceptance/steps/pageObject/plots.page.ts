// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import {expect, Locator, Page} from "@playwright/test";
import {CommonPage, UI_REQ_LABEL_SUFFIX} from "./common.page";

const diagramFields = {
    "Bar Diagram": [
        "X Axis Title" + UI_REQ_LABEL_SUFFIX,
        "Y Axis Title" + UI_REQ_LABEL_SUFFIX,
        "Categories" + UI_REQ_LABEL_SUFFIX,
        "Values" + UI_REQ_LABEL_SUFFIX,
        "Bar style" + UI_REQ_LABEL_SUFFIX
    ],
    "Pie Chart": [
        "Categories" + UI_REQ_LABEL_SUFFIX,
        "Values" + UI_REQ_LABEL_SUFFIX
    ],
    "Histogram": [
        "X Axis Title" + UI_REQ_LABEL_SUFFIX,
        "Y Axis Title" + UI_REQ_LABEL_SUFFIX,
        "Histogram Style" + UI_REQ_LABEL_SUFFIX,
        "Histogram Type" + UI_REQ_LABEL_SUFFIX,
        "Values" + UI_REQ_LABEL_SUFFIX,
        "Interval",
        "Min Value",
        "Max Value"
    ],
    "Scatter Plot": [
        "X Axis Title" + UI_REQ_LABEL_SUFFIX,
        "Y Axis Title" + UI_REQ_LABEL_SUFFIX,
        "X Axis" + UI_REQ_LABEL_SUFFIX,
        "Y Axis" + UI_REQ_LABEL_SUFFIX
    ],
    "Time Series Plot": [
        "X Axis Title" + UI_REQ_LABEL_SUFFIX,
        "Y Axis Title" + UI_REQ_LABEL_SUFFIX,
        "Categories" + UI_REQ_LABEL_SUFFIX,
        "Values" + UI_REQ_LABEL_SUFFIX
    ]
};


export class PlotsPage extends CommonPage {
    readonly plotsForm: Locator;
    readonly plotTypeLocator: Locator;
    readonly plotConfigurationAccordion: Locator;
    readonly plotDetailsAccordion: Locator;
    readonly plotIconLocator: Locator;
    readonly plotDetailsLocator: Locator;

    constructor(page: Page) {
        super(page);
        this.plotsForm = page.getByTestId("plot-form");
        this.plotConfigurationAccordion = page.getByTestId("plot-configuration-accordion");
        this.plotTypeLocator = this.plotConfigurationAccordion.getByPlaceholder("Select plot type");
        this.plotDetailsAccordion = page.getByTestId("plot-details-accordion");
        this.plotIconLocator = page.getByRole('button', {name: 'show plots'})
        this.plotDetailsLocator = page.getByRole('heading', {name: 'Plots'}).first()
    }


    async selectPlotType(type: string) {
        await this.plotTypeLocator.click()
        await this.page.getByRole('option', {name: type}).click()
    }

    async formForPlotType(type: string) {
        await expect(this.plotTypeLocator).toHaveValue(type)
        await expect(this.plotConfigurationAccordion).toBeVisible();
        const fields = diagramFields[type]
        for (const field of fields) {
            await expect(this.plotConfigurationAccordion.getByLabel(field, {exact: true})).toBeVisible();
        }
    }

    async fillPlotDetails(data: any) {
        if (data.Name !== undefined) await this.page.getByRole('textbox', {name: 'Name'}).fill(data.Name);
        if (data['Association Type'] !== undefined) {
            await this.page.getByRole('combobox', {name: 'Association Type'}).click();
            if (data['Association Type'] === '') {
                if (await this.clearButton('Association Type').isVisible()) {
                    await this.clearButton('Association Type').click();
                } else {
                    await this.page.getByRole('combobox', {name: 'Association Type'}).press('Tab');
                }
            } else {
                await this.page.getByRole('option', {name: data['Association Type'], exact: true}).click();
            }
        }
    }

    async fillPlotOptions(data: any) {
        for (const field of data) {
            const label = field.Option;
            const value = field.Value;
            const textbox = this.plotConfigurationAccordion.getByRole('textbox', {name: label}).first();
            const combobox = this.plotConfigurationAccordion.getByRole('combobox', {name: label}).first();
            const spinbutton = this.plotConfigurationAccordion.getByRole('spinbutton', {name: label}).first();
            if (await textbox.count() > 0) {
                await textbox.fill(value);
            } else if (await combobox.count() > 0) {
                if (value) {
                    await combobox.click();
                    if (value === '') {
                        if (await this.clearButton(label).isVisible()) {
                            await this.clearButton(label).click();
                        } else {
                            await combobox.press('Tab');
                        }
                    } else {
                        await this.page.getByRole('option', {name: value}).click();
                    }
                }
            } else if (await spinbutton.count() > 0) {
                if (value) {
                    await spinbutton.fill(value);
                }
            } else {
                throw new Error(`No field with label ${label} found`);
            }
        }
    }

    async verifyPlotsAreVisible(data: any) {
        for (const plotName of data) {
            await expect(this.page.getByRole('button', {name: plotName.Plot, exact: true})).toBeVisible();
        }
    }

}
