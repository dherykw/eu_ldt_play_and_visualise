import {Locator, Page, expect} from "@playwright/test";
import {CommonPage} from "./common.page";

export class MapsPage extends CommonPage {
    private dataLayerForm: Locator;
    private mapVisualisationForm: Locator;
    private mapsSubmenu: Locator;
    private mapGridLocator: Locator;
    private mapItemLocator: (name: string) => Locator;
    private moreButtonInMap: (name: string) => Locator;

    constructor(page: Page) {
        super(page);
        this.dataLayerForm = page.getByTestId("data-layer-form");
        this.mapVisualisationForm = page.getByTestId('map-form')
        this.mapsSubmenu = page.locator('.mapsbar');
        this.mapGridLocator = page.getByTestId('map-grid-container');
        this.mapItemLocator = (name: string) => this.mapGridLocator.getByTestId(/map-item-/).filter({hasText: name});
        this.moreButtonInMap = (name: string) => this.mapItemLocator(name).locator("[id^=\"long-button-\"]");
    }

    async navigateToMapsSubpage(name: string) {
        await this.mapsSubmenu.getByRole('link', {name}).click();
    }

    async dataLayerFormDisplayed() {
        await expect(this.dataLayerForm)
            .toBeVisible();
    }

    async mapVisualisationFormDisplayed() {
        await expect(this.mapVisualisationForm)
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

    async fillMapVisualisationForm(data: any) {
        if (data.Name !== undefined) await this.page.getByRole('textbox', {name: 'Name'}).fill(data.Name);
        if (data.Description !== undefined) await this.page.getByRole('textbox', {name: 'Description'}).fill(data.Description);
        if (data['Scope Type'] !== undefined) {
            if (data['Scope Type'] === '') {
                await this.page.getByRole('combobox', {name: 'Scope Type'}).focus()
                if (await this.clearButton('Scope Type').isVisible()) {
                    await this.clearButton('Scope Type').click();
                }
            } else {
                await this.page.getByRole('combobox', {name: 'Scope Type'}).click();
                await this.page.getByRole('option', {name: data['Scope Type']}).click();
            }
        }

        if (data['Map Style Information'] !== undefined) {
            if (data['Map Style Information'] === '') {
                await this.page.getByRole('combobox', {name: 'Style'}).focus()
                if (await this.clearButton('Style').isVisible()) {
                    await this.clearButton('Style').click();
                }
            } else {
                await this.page.getByRole('combobox', {name: 'Style'}).click();
                await this.page.getByRole('option', {name: data['Map Style Information']}).click();
            }
        }
    }

    async openMoreInMaps(name: string) {
        await this.moreButtonInMap(name).click();
    }
}
