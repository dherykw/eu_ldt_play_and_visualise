import {Locator, Page, expect} from "@playwright/test";
import {CommonPage} from "./common.page";
import {compareImages, draggingItems} from "../../support/commonFunctions";


export class MapsPage extends CommonPage {
    private dataLayerForm: Locator;
    private mapVisualisationForm: Locator;
    private mapsSubmenu: Locator;
    private mapGridLocator: Locator;
    private mapItemLocator: (name: string) => Locator;
    private moreButtonInMap: (name: string) => Locator;
    private addLayerToMapButton: Locator;
    private mapItemsListLayersLocator: Locator;
    public mapActionButtons: (name: string) => Locator;
    private visibilityButton: (name: string) => Locator;
    private mapsFormItems: Locator;
    private initialMapScreenshot: Buffer | null = null;
    private layoutColorPickerLocator: Locator;

    constructor(page: Page) {
        super(page);
        this.dataLayerForm = page.getByTestId("data-layer-form");
        this.mapVisualisationForm = page.getByTestId('map-form')
        this.mapsSubmenu = page.locator('.mapsbar');
        this.mapGridLocator = page.getByTestId('map-grid-container');
        this.mapItemLocator = (name: string) => this.mapGridLocator.getByTestId(/map-item-/).filter({hasText: name});
        this.moreButtonInMap = (name: string) => this.mapItemLocator(name).locator("[id^=\"long-button-\"]");
        this.addLayerToMapButton = this.mapVisualisationForm.getByRole('button', {name: 'Add Layer'});
        this.mapItemsListLayersLocator = this.page.getByTestId('maps-form-list-Layers')
        this.mapsFormItems = this.page.getByTestId('maps-form-item')
        this.layoutColorPickerLocator = this.page.getByTestId('configuration.color-color-selector')
        this.visibilityButton = (name: string) => this.mapsFormItems.filter({hasText: name}).getByTestId('maps-form-list-item-visibility');
        this.mapActionButtons = (name: string) => this.page.getByTestId('map-actions-buttons').getByRole('button', {name})
    }

    // maps-form-list-item-visibility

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
                await this.page.getByRole('combobox', {name: 'Style'}).press('Tab');
            }
        }
    }

    async openMoreInMaps(name: string) {
        await this.moreButtonInMap(name).click();
    }

    async fillLayerForm(layerData: any) {
        if (layerData.Name !== undefined) await this.mapItemsListLayersLocator.getByRole('textbox', {name: 'Name'}).fill(layerData.Name);
        if (layerData['DataLayers'] !== undefined) {
            await this.mapItemsListLayersLocator.getByRole('combobox', {name: 'DataLayers'}).click();
            if (layerData['DataLayers'] === '') {
                if (await this.clearButton('DataLayers').isVisible()) {
                    await this.clearButton('DataLayers').click();
                }
            } else {
                await this.page.getByRole('combobox', {name: 'DataLayers'}).fill(layerData['DataLayers']);
                await this.page.getByRole('option', {name: layerData['DataLayers'], exact: true}).click();
            }
        }
        if (layerData['Type'] !== undefined) {
            await this.page.getByRole('combobox', {name: 'Type', exact: true}).click();
            if (layerData['Type'] === '') {
                if (await this.clearButton('Type').isVisible()) {
                    await this.clearButton('Type').click();
                }
            } else {
                await this.page.getByRole('combobox', {name: 'Type', exact: true}).fill(layerData['Type']);
                await this.page.getByRole('option', {name: layerData['Type'], exact: true}).click();
            }

        }

        if (layerData['Color'] !== undefined && layerData['Color'] !== '') {
            await this.mapItemsListLayersLocator.getByRole('textbox', {name: 'Color'}).locator('..').click();
            if (!await this.layoutColorPickerLocator.locator('div').filter({hasText: /^Hex$/}).getByRole('textbox').isVisible()) {
                await this.mapItemsListLayersLocator.getByRole('textbox', {name: 'Color'}).locator('..').click();
            }
            await expect(this.layoutColorPickerLocator.locator('div').filter({hasText: /^Hex$/}).getByRole('textbox')).toBeVisible();
            await this.layoutColorPickerLocator.locator('div').filter({hasText: /^Hex$/}).getByRole('textbox').fill(layerData.Color);
            await this.page.getByRole('button', {name: 'Ok'}).click();
        }
        if (layerData.Opacity !== undefined) await this.mapItemsListLayersLocator.getByRole('spinbutton', {name: 'Opacity'}).fill(layerData.Opacity);
    }

    async fillAddingLayerToMapForm(data: any) {
        for (const layerData of data) {
            await this.addLayerToMapButton.click();
            await this.fillLayerForm(layerData);
            await this.page.getByRole('button', {name: 'OK'}).click();
        }
    }

    async visualCheckMapImage(name: string,) {
        await this.page.waitForTimeout(2000);
        await this.page.screenshot()
        await expect(this.page.getByRole('img', {
            name: "Map for " + name,
            exact: true
        })).toHaveScreenshot({maxDiffPixels: 50});
    }

    async clickMoreOnLayerItem(name: string,) {
        await this.mapItemsListLayersLocator.getByTestId('maps-form-item').filter({hasText: name}).locator("[id^=\"long-button-\"]").click();
    }

    async isLayerVisibleInMapLayerList(name: string, isVisible: boolean) {
        if (isVisible) await expect(this.mapItemsListLayersLocator.getByTestId('maps-form-item').filter({hasText: name})).toBeVisible()
        else await expect(this.mapItemsListLayersLocator.getByTestId('maps-form-item').filter({hasText: name})).not.toBeVisible()
    }

    async openKanbanMapDetails(name: string) {
        await this.mapItemLocator(name).getByRole('button', {name: 'Open'}).click();
    }

    async isMapVisible(name: string, isVisible: boolean) {
        if (isVisible) await expect(this.mapItemLocator(name)).toBeVisible()
        else await expect(this.mapItemLocator(name)).not.toBeVisible()
    }

    async mapListVisible(mapList: any, isVisible: boolean) {
        for (const map of mapList) {
            await this.isMapVisible(map[0], isVisible)
        }
    }

    async clickVisibilityButton(layerName: string) {
        const beforeClick = await this.visibilityButton(layerName).screenshot();
        await this.visibilityButton(layerName).click();
        await this.page.waitForTimeout(500);
        const afterClick = await this.visibilityButton(layerName).screenshot();
        expect(Buffer.compare(beforeClick, afterClick)).not.toBe(0);

    }


    async mapDetailsAreVisible() {
        await expect(this.mapVisualisationForm.getByRole('textbox', {name: 'Name'})).toBeDisabled();
        await expect(this.mapVisualisationForm.getByRole('textbox', {name: 'Description'})).toBeDisabled();
    }

    async captureMapScreenshot() {
        this.initialMapScreenshot = await this.page.getByTestId('map-view-container').screenshot();
    }

    async verifyMapHasChanged() {
        if (!this.initialMapScreenshot) {
            throw new Error('No initial screenshot captured. Call captureMapScreenshot() first.');
        }

        const currentScreenshot = await this.page.getByTestId('map-view-container').screenshot();
        expect(Buffer.compare(this.initialMapScreenshot, currentScreenshot)).not.toBe(0);
    }

    async moveLayerToTop(name: string) {
        const topLayer = this.mapItemsListLayersLocator.getByTestId('maps-form-item').first()
        const layerToMove = this.mapItemsListLayersLocator.getByTestId('maps-form-item').filter({hasText: name})
        await draggingItems({page: this.page, fromLocator: layerToMove, toLocator: topLayer})
    }

    async checkSortedLayers(data: any) {
        for (let i = 0; i < data.length; i++) {
            const layerLocator = this.mapItemsListLayersLocator.getByTestId('maps-form-item').nth(i)
            await expect(layerLocator).toContainText(data[i].layerName)
        }
    }

    async checkVisibilityButton({layerName, visibility}: { layerName: string, visibility: string }) {
        const visibilityButton = this.visibilityButton(layerName)
        if (visibility === 'show') {
            await expect(visibilityButton.getByTestId('visibility-on')).toBeVisible()
        } else {
            await expect(visibilityButton.getByTestId('visibility-off')).toBeVisible()
        }
    }

    async compareMapsAreSame(isNotSame: boolean) {
        await this.page.waitForTimeout(2000);
        await expect(this.page.getByTestId('map-view-container')).toHaveCount(2)

        const leftMap = await this.page.getByTestId('map-view-container').nth(0).screenshot();
        const rightMap = await this.page.getByTestId('map-view-container').nth(1).screenshot();

        await compareImages(leftMap, rightMap, !isNotSame)
    }

    async compareClickButton(buttonName: string, leftOrRight: string) {
        const buttonsLocator = this.page.getByTestId('map-toolbar-side-by-side').nth(leftOrRight === 'right' ? 1 : 0)
        await buttonsLocator.getByRole('button', {name: buttonName}).click()
    }
}
