import {Locator, Page, expect} from "@playwright/test";
import {CommonPage} from "./common.page";

export class MapsPage extends CommonPage {
    private dataLayerForm: Locator;
    private mapsSubmenu: Locator;

    constructor(page: Page) {
        super(page);
        this.dataLayerForm = page.getByTestId("data-layer-form");
        this.mapsSubmenu = page.locator('.mapsbar');
    }

    async navigateToMapsSubpage(name: string) {
        await this.mapsSubmenu.getByRole('link', {name}).click();
    }

    async dataLayerFormDisplayed() {
        await expect(this.dataLayerForm)
            .toBeVisible();
    }

    async fillDataLayerForm(data) {
        console.log(data);
        // await this.page.getByRole("textbox", {name: "Name"})
        //     .fill(name);
        //
    }
}
