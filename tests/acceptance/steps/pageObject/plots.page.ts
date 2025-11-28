// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import {expect, Locator, Page} from "@playwright/test";
import {CommonPage} from "./common.page";

const diagramFields = {
    "Bar Diagram": ["X Axis Title", "Y Axis Title", "Categories", "Values", "Bar style"],
    "Pie Chart": ["Categories", "Values"],
    "Histogram": ["X Axis Title", "Y Axis Title", "Histogram Style", "Histogram Type", "Values", "Interval", "Min Value", "Max Value"],
    "Scatter Plot": ["X Axis Title", "Y Axis Title", "X Axis", "Y Axis"],
    "Time Series Plot": ["X Axis Title", "Y Axis Title", "Categories", "Values"]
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
        this.plotTypeLocator = page.getByRole("combobox", {name: "Plot Type"});
        this.plotConfigurationAccordion = page.getByTestId("plot-configuration-accordion");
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
            const textbox = this.plotConfigurationAccordion.getByRole('textbox', {name: label, exact: true});
            const combobox = this.plotConfigurationAccordion.getByRole('combobox', {name: label, exact: true});
            const spinbutton = this.plotConfigurationAccordion.getByRole('spinbutton', {name: label, exact: true});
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
