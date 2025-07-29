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

    async fillDataLayerForm(data: any) {
        if (data.Name !== undefined) await this.page.getByRole('textbox', {name: 'Name'}).fill(data.Name);
        if (data['Data Layer Type'] !== undefined) {
            await this.page.getByRole('combobox', {name: 'Data Layer Type'}).click();
            await this.page.getByRole('option', {name: data['Data Layer Type']}).click();
        }
        if (data['Data Source'] !== undefined) {
            await this.page.getByRole('combobox', {name: 'Data Source'}).click();
            if (data['Data Source'] === '') {
                if (await this.clearButton('Data Source').isVisible()) {
                    await this.clearButton('Data Source').click();
                }
            } else {
                await this.page.getByRole('combobox', {name: 'Data Source'}).fill(data['Data Source']);
                await this.page.getByRole('option', {name: data['Data Source'], exact: true}).click();
            }

        }
        if (data['Scope Type'] !== undefined) {
            await this.page.getByRole('combobox', {name: 'Scope Type'}).click();
            await this.page.getByRole('option', {name: data['Scope Type']}).click();
        }
        if (data['Municipality'] !== undefined) {
            await this.page.getByRole('combobox', {name: 'Municipality'}).click();
            if (data['Municipality'] === '') {
                if (await this.clearButton('Municipality').isVisible()) {
                    await this.clearButton('Municipality').click();
                }
            } else {
                await this.page.getByRole('combobox', {name: 'Municipality'}).fill(data['Municipality']);
                await this.page.getByRole('option', {name: data['Municipality'], exact: true}).click();
            }
        }

    }
}
