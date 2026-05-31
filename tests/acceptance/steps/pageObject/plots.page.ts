// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 *   Fernando Navarro Páez
 */
import {expect, Locator, Page} from "@playwright/test";
import {CommonPage, UI_REQ_LABEL_SUFFIX} from "./common.page";

const UI = {
    NAME_LABEL: "Name" + UI_REQ_LABEL_SUFFIX,
} as const;

const diagramFields: Record<string, string[]> = {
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

    }

    async fillPlotOptions(data: any) {
        for (const field of data) {
            await this.fillField(field.Option, field.Value);
        }
    }

    private async fillField(label: string, value: string) {
        const fieldHandlers = [
            { role: 'textbox', handler: (locator: Locator) => locator.fill(value) },
            { role: 'combobox', handler: (locator: Locator) => this.handleCombobox(locator, label, value) },
            { role: 'spinbutton', handler: (locator: Locator) => value && locator.fill(value) }
        ];

        for (const {role, handler} of fieldHandlers) {
            const locator = this.plotConfigurationAccordion.getByRole(role as any, {name: label}).first();
            if (await locator.count() > 0) {
                await handler(locator);
                return;
            }
        }

        throw new Error(`No field with label ${label} found`);
    }

    private async handleCombobox(combobox: Locator, label: string, value: string) {
        await combobox.click();

        if (!value) {
            await this.page.keyboard.press('Escape');
            await this.page.keyboard.press('Tab');
            return;
        }

        if (value === '') {
            const clearBtn = this.clearButton(label);
            if (await clearBtn.isVisible()) {
                await clearBtn.click();
            } else {
                await combobox.press('Tab');
            }
        } else {
            await this.page.getByRole('option', {name: value}).click();
        }
    }

  async verifyPlotsAreVisible(data: any) {
    for (const plotName of data) {
      if (await this.page.getByText('Loading plots...').isVisible()) {
        await expect(this.page.getByText('Loading plots...')).not.toBeVisible();
      }
      await this.page.waitForLoadState('networkidle');
      await expect(this.page.getByRole('button').filter({ has: this.page.getByText(plotName.Plot) })).toBeVisible();
    }
    }
}
