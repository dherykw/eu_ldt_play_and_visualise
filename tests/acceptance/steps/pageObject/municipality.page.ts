// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import {Locator, Page, expect} from "@playwright/test";
import {CommonPage, UI_REQ_LABEL_SUFFIX} from "./common.page";
import {toCamelCase} from "../../support/commonFunctions";

const UI = {
    FORM_TESTID: "municipality-form", // testId kept for reference
    DATA_SOURCES_LABEL: "Data Sources",
    NAME_LABEL: "Name" + UI_REQ_LABEL_SUFFIX,
    REGION_LABEL: "Region" + UI_REQ_LABEL_SUFFIX,
    MAX_LATITUDE_LABEL: "Max Latitude" + UI_REQ_LABEL_SUFFIX,
    MAX_LONGITUDE_LABEL: "Max Longitude" + UI_REQ_LABEL_SUFFIX,
    MIN_LATITUDE_LABEL: "Min Latitude" + UI_REQ_LABEL_SUFFIX,
    MIN_LONGITUDE_LABEL: "Min Longitude" + UI_REQ_LABEL_SUFFIX
} as const;

type GeoBoundaryOptions = {
    lengthAfterDot?: number;
    fieldName?: string;
};

export class MunicipalityPage extends CommonPage {
    readonly municipalityForm: Locator;
    readonly dataSourceDropDown: Locator;
    readonly dataSourceList: Locator;
    readonly dataSourceListOptions: (name: string) => Locator;

    constructor(page: Page) {
        super(page);
        this.municipalityForm = page.getByTestId(UI.FORM_TESTID);
        this.dataSourceDropDown = this.page.getByRole("combobox", {name: UI.DATA_SOURCES_LABEL});
        this.dataSourceList = this.page.getByRole("listbox");
        this.dataSourceListOptions = (name: string) => this.page.getByRole("option", {name});
    }

    async municipalityFormDisplayed() {
        await expect(this.municipalityForm)
            .toBeVisible();
    }

    async fillMunicipalityForm(name: string, isEditing?: boolean, dataSourceName = "MUN_test") {
        await this.page.getByRole("textbox", {name: UI.NAME_LABEL})
            .fill(name);
        await this.page.getByRole("textbox", {name: UI.REGION_LABEL})
            .fill("AT_test");
        if (!isEditing) {
            await this.page.getByRole("combobox", {name: UI.DATA_SOURCES_LABEL})
                .fill(dataSourceName);
            await this.page.getByRole("option", {name: dataSourceName, exact: true})
                .click();
        }
        await this.spinButtonLocator(UI.MAX_LATITUDE_LABEL)
            .fill("1");
        await this.spinButtonLocator(UI.MAX_LONGITUDE_LABEL)
            .fill("1");
        await this.spinButtonLocator(UI.MIN_LATITUDE_LABEL)
            .fill("-1");
        await this.spinButtonLocator(UI.MIN_LONGITUDE_LABEL)
            .fill("-1");

    }

    async fillMunicipalityFormWithoutField(emptyFieldName: string) {
        if (emptyFieldName === "Data Sources") {
            await this.dataSourceDropDown.click();
            await this.page.keyboard
                .press("Backspace");
        } else if (emptyFieldName.includes("Min") || emptyFieldName.includes("Max")) {
            await this.spinButtonLocator(emptyFieldName)
                .fill("");
        } else {
            await this.page.getByRole("textbox", {name: emptyFieldName})
                .clear();
        }
    }

    async fillMunicipalityFormWithInvalidFieldValue(invalidFieldName: string) {
        await this.page.getByRole("textbox", {name: invalidFieldName})
            .fill("");
    }

    async generateBounds() {
        const minLatitude = Number((-90 + Math.random() * 180));
        const maxLatitude = Number((minLatitude + Math.random() * (90 - minLatitude)));

        const minLongitude = Number((-180 + Math.random() * 360));
        const maxLongitude = Number((minLongitude + Math.random() * (180 - minLongitude)));

        return {
            minLatitude: minLatitude,
            minLongitude: minLongitude,
            maxLatitude: maxLatitude,
            maxLongitude: maxLongitude
            // .slice(0, -1) + "1"

        };
    }

    async fillGeoBoundary(options: GeoBoundaryOptions) {
        const defaultMaxLength = 5;
        const boundaries = await this.generateBounds();
        await this.spinButtonLocator(UI.MAX_LATITUDE_LABEL)
            .fill(boundaries.maxLatitude.toFixed(defaultMaxLength));
        await this.spinButtonLocator(UI.MIN_LATITUDE_LABEL)
            .fill(boundaries.minLatitude.toFixed(defaultMaxLength));
        await this.spinButtonLocator(UI.MAX_LONGITUDE_LABEL)
            .fill(boundaries.maxLongitude.toFixed(defaultMaxLength));
        await this.spinButtonLocator(UI.MIN_LONGITUDE_LABEL)
            .fill(boundaries.minLongitude.toFixed(defaultMaxLength));
        await this.spinButtonLocator(UI.MIN_LONGITUDE_LABEL)
            .press("Tab");
        if (options.fieldName) {
            await this.spinButtonLocator(options.fieldName)
                .fill(boundaries[toCamelCase(options.fieldName)].toFixed(options.lengthAfterDot)
                    .slice(0, -1) + "1");
            await this.spinButtonLocator(options.fieldName)
                .press("Tab");
        }
        await this.page.waitForLoadState("networkidle");
    }

    async openDataSourceDropDown() {
        await this.dataSourceDropDown.click();
    }

    async dataSourcesListContain(name: string, visible: boolean = true) {
        if (visible) {
            await expect(this.dataSourceList)
                .toHaveValue(name);
        } else {
            if (await this.dataSourceList.isVisible()) {
                await expect(this.dataSourceListOptions(name))
                    .not
                    .toBeVisible();
            }
        }
    }

    async addDataSource(name: string) {
        await this.openDataSourceDropDown();
        await this.dataSourceDropDown.fill(name);
        await this.dataSourceListOptions(name)
            .click();
        await this.page.keyboard
            .press("Tab");
    }
}
