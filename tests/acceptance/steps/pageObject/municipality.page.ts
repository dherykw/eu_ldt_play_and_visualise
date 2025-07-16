import {Locator, Page, expect} from "@playwright/test";
import {CommonPage} from "./common.page";
import {toCamelCase} from "../../support/commonFunctions";

type GeoBoundaryOptions = {
    lengthAfterDot?: number;
    fieldName?: string;
};

export class MunicipalityPage extends CommonPage {
    private municipalityForm: Locator;

    constructor(page: Page) {
        super(page);
        this.municipalityForm = page.getByTestId("municipality-form");
    }

    async municipalityFormDisplayed() {
        await expect(this.municipalityForm)
            .toBeVisible();
    }

    async fillMunicipalityForm(name: string, isEditing?: boolean, dataSourceName = "MUN_test") {
        await this.page.getByRole("textbox", {name: "Name"})
            .fill(name);
        await this.page.getByRole("textbox", {name: "Region"})
            .fill("AT_test");
        if (!isEditing) {
            await this.page.getByRole("combobox", {name: "Data Sources"})
                .fill(dataSourceName);
            await this.page.getByRole("option", {name: dataSourceName})
                .click();
        }
        await this.spinButtonLocator("Max Latitude")
            .fill("1");
        await this.spinButtonLocator("Max Longitude")
            .fill("1");

    }

    async fillMunicipalityFormWithoutField(emptyFieldName: string) {
        if (emptyFieldName === "Data Sources") {
            await this.page.getByRole("combobox", {name: "Data Sources"})
                .click();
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
        await this.spinButtonLocator("Max Latitude")
            .fill(boundaries.maxLatitude.toFixed(defaultMaxLength));
        await this.spinButtonLocator("Min Latitude")
            .fill(boundaries.minLatitude.toFixed(defaultMaxLength));
        await this.spinButtonLocator("Max Longitude")
            .fill(boundaries.maxLongitude.toFixed(defaultMaxLength));
        await this.spinButtonLocator("Min Longitude")
            .fill(boundaries.minLongitude.toFixed(defaultMaxLength));
        if (options.fieldName) {
            await this.spinButtonLocator(options.fieldName)
                .fill(boundaries[toCamelCase(options.fieldName)].toFixed(options.lengthAfterDot)
                    .slice(0, -1) + "1");
            await this.spinButtonLocator(options.fieldName)
                .press("Tab");
        }
    }
}
