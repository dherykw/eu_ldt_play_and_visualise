// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import {Locator, Page, expect} from "@playwright/test";
import {CommonPage, UI_REQ_LABEL_SUFFIX} from "./common.page";
import {compareImages, draggingItems} from "../../support/commonFunctions";

const UI = {
    DATA_LAYER_FORM_TESTID: "data-layer-form",
    MAP_FORM_TESTID: "map-form",
    ADD_BUTTON_TEXT: "Add",
    NAME_LABEL: "Name" + UI_REQ_LABEL_SUFFIX,
    DATA_SOURCE_LABEL: "Data Source" + UI_REQ_LABEL_SUFFIX,
    SCOPE_TYPE_LABEL: "Scope",
    MUNICIPALITY_LABEL: "Municipality",
    DESCRIPTION_LABEL: "Description",
    STYLE_LABEL: "Style",
    MUNICIPALITIES_LABEL: "Municipalities",
    COLOR_LABEL: "Colour",
    HEX_LABEL: /^Hex$/,
    OK_BUTTON_TEXT: "Ok",
    OPACITY_LABEL: "Opacity",
    CONFIRM_BUTTON_TEXT: "Confirm",
    MAP_IMG_NAME_PREFIX: "Map for ",
    ZOOM_PREFIX: "Zoom ",
    INTERACTIVE_LABEL: "Interactive",
    TYPE_LABEL: "Type" + UI_REQ_LABEL_SUFFIX,
    FONT: "Font",
    COLOR_TYPE_LABEL: "Type",
    DATALAYERS_LABEL: "Data Layers",
    PLOT_LABEL: "Plot"
} as const;

export class MapsPage extends CommonPage {
    readonly dataLayerForm: Locator;
    readonly mapVisualisationForm: Locator;
    readonly mapsSubmenu: Locator;
    readonly mapGridLocator: Locator;
    readonly mapItemLocator: (name: string) => Locator;
    readonly moreButtonInMap: (name: string) => Locator;
    readonly addLayerToMapButton: Locator;
    readonly addPlotToMapButton: Locator;
    readonly mapItemsListLayersLocator: Locator;
    readonly mapItemsListPlotsLocator: Locator;
    readonly mapActionButtons: (name: string) => Locator;
    readonly visibilityButton: (name: string) => Locator;
    readonly mapsFormItems: Locator;
    public initialMapScreenshot: any;
    readonly layoutDefaultColorPickerLocator: Locator;
    readonly layoutMaxColorPickerLocator: Locator;
    readonly mapZoomValue: Locator
    readonly zoomButton: (name: string) => Locator
    readonly mapLocator: Locator
    readonly mapCompareLocator: Locator
    readonly layerPlotButtonLocator: Locator
    readonly mapButtonLocator: Locator
    readonly interactiveSwitchLocator: Locator
    readonly colorBox: Locator

    constructor(page: Page) {
        super(page);
        this.dataLayerForm = page.getByTestId(UI.DATA_LAYER_FORM_TESTID);
        this.mapVisualisationForm = page.getByTestId(UI.MAP_FORM_TESTID)
        this.mapsSubmenu = page.locator('.mapsbar');
        this.mapGridLocator = page.getByTestId('map-grid-container');
        this.mapItemsListLayersLocator = this.page.getByTestId('maps-form-list-Layers')
        this.mapItemsListPlotsLocator = this.page.getByTestId('maps-form-list-Plots')
        this.mapItemLocator = (name: string) => this.mapGridLocator.getByTestId(/map-item-/).filter({hasText: name});
        this.moreButtonInMap = (name: string) => this.mapItemLocator(name).locator("[id^=\"long-button-\"]");
        this.addLayerToMapButton = this.mapItemsListLayersLocator.getByText(UI.ADD_BUTTON_TEXT, {exact: true});
        this.addPlotToMapButton = this.mapItemsListPlotsLocator.getByText(UI.ADD_BUTTON_TEXT, {exact: true});
        this.mapsFormItems = this.page.getByTestId('maps-form-item')
        this.layoutDefaultColorPickerLocator = this.page.getByTestId('configuration.color_default-color-selector')
        this.layoutMaxColorPickerLocator = this.page.getByTestId('configuration.color_maxColor-color-selector')
        this.visibilityButton = (name: string) => this.mapsFormItems.filter({hasText: name}).getByTestId('maps-form-list-item-visibility');
        this.mapActionButtons = (name: string) => this.page.getByTestId('map-actions-buttons').getByRole('button', {name})
        this.mapZoomValue = this.page.getByTestId('zoom-level-indicator')
        this.zoomButton = (option: string) => this.page.getByRole('button', {name: `${UI.ZOOM_PREFIX}${option}`})
        this.mapLocator = this.page.getByTestId('map-view-container')
        this.mapCompareLocator = this.page.getByTestId('map-compare-one')
        this.layerPlotButtonLocator = this.mapVisualisationForm.getByTestId('layers-plots-button')
        this.mapButtonLocator = this.mapVisualisationForm.getByTestId('map-information-button')
        this.interactiveSwitchLocator = this.page.getByRole('checkbox', {name: UI.INTERACTIVE_LABEL})
        this.colorBox = this.page.getByTestId('layer-color-configuration')
    }

    async waitForZoomToNotChange(index = 0) {
        let zoomChanged = true
        if (await this.mapZoomValue.nth(index).isVisible()) {
            let initialZoomValue = await this.mapZoomValue.nth(index).textContent();
            let retry = 0;
            while (zoomChanged && retry < 10) {
                initialZoomValue = await this.mapZoomValue.nth(index).textContent();
                await this.page.waitForTimeout(1000);
                const finalZoomValue = await this.mapZoomValue.nth(index).textContent();
                if (finalZoomValue === initialZoomValue) {
                    zoomChanged = false;
                }
                retry++;
            }
        }
        await this.page.waitForLoadState('networkidle');
    }

    async waitForZoomToStartChanging() {
        let zoomNotChanged = true
        await expect(this.mapZoomValue.first()).toBeVisible();
        const initialZoomValue = await this.mapZoomValue.first().textContent();
        let retry = 0;
        while (zoomNotChanged && retry < 10) {
            const finalZoomValue = await this.mapZoomValue.first().textContent();
            if (finalZoomValue !== initialZoomValue) {
                zoomNotChanged = false;
            }
            await this.page.waitForTimeout(1000);
            retry++;
        }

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
        if (data.Name !== undefined) await this.page.getByRole('textbox', {name: UI.NAME_LABEL}).fill(data.Name);
        if (data['Data Layer Type'] !== undefined) {
            await this.page.getByRole('combobox', {name: UI.TYPE_LABEL}).click();
            await this.page.getByRole('option', {name: data['Data Layer Type']}).click();
        }
        if (data['Data Source'] !== undefined) {
            await this.page.getByRole('combobox', {name: UI.DATA_SOURCE_LABEL}).click();
            if (data['Data Source'] === '') {
                if (await this.clearButton(UI.DATA_SOURCE_LABEL).isVisible()) {
                    await this.clearButton(UI.DATA_SOURCE_LABEL).click();
                }
            } else {
                await this.page.getByRole('combobox', {name: UI.DATA_SOURCE_LABEL}).fill(data['Data Source']);
                await this.page.getByRole('option', {name: data['Data Source'], exact: true}).click();
            }

        }
        if (data['Scope'] !== undefined) {
            await this.page.getByRole('combobox', {name: UI.SCOPE_TYPE_LABEL}).click();
            await this.page.getByRole('option', {name: data['Scope']}).click();
        }
        if (data['Interval']) {
            await this.page.getByRole('spinbutton').fill(data['Interval']);
        }
        if (data['Municipality'] !== undefined) {
            await this.page.getByRole('combobox', {name: UI.MUNICIPALITY_LABEL}).click();
            if (data['Municipality'] === '') {
                if (await this.clearButton(UI.MUNICIPALITY_LABEL).isVisible()) {
                    await this.clearButton(UI.MUNICIPALITY_LABEL).click();
                }
            } else {
                await this.page.getByRole('combobox', {name: UI.MUNICIPALITY_LABEL}).fill(data['Municipality']);
                await this.page.getByRole('option', {name: data['Municipality'], exact: true}).click();
            }
        }
    }

    async fillMapVisualisationForm(data: any) {
        if (data.Name !== undefined) await this.page.getByRole('textbox', {name: UI.NAME_LABEL}).fill(data.Name);
        if (data.Description !== undefined) await this.page.getByRole('textbox', {name: UI.DESCRIPTION_LABEL}).fill(data.Description);
        if (data['Scope'] !== undefined) {
            if (data['Scope'] === '') {
                await this.page.getByRole('combobox', {name: UI.SCOPE_TYPE_LABEL}).focus()
                if (await this.clearButton(UI.SCOPE_TYPE_LABEL).isVisible()) {
                    await this.clearButton(UI.SCOPE_TYPE_LABEL).click();
                }
            } else {
                await this.page.getByRole('combobox', {name: UI.SCOPE_TYPE_LABEL}).click();
                await this.page.getByRole('option', {name: data['Scope']}).click();
            }
        }

        if (data['Map Style Information'] !== undefined) {
            if (data['Map Style Information'] === '') {
                await this.page.getByRole('combobox', {name: UI.STYLE_LABEL}).focus()
                if (await this.clearButton(UI.STYLE_LABEL).isVisible()) {
                    await this.clearButton(UI.STYLE_LABEL).click();
                }
            } else {
                await this.page.getByRole('combobox', {name: UI.STYLE_LABEL}).click();
                await this.page.getByRole('option', {name: data['Map Style Information']}).click();
                await this.page.getByRole('combobox', {name: UI.STYLE_LABEL}).press('Tab');
            }
        }
        if (data['Municipalities'] !== undefined) {
            if (data['Municipalities'] === '') {
                await this.page.getByRole('combobox', {name: UI.MUNICIPALITIES_LABEL}).focus()
                if (await this.clearButton(UI.MUNICIPALITIES_LABEL).isVisible()) {
                    await this.clearButton(UI.MUNICIPALITIES_LABEL).click();
                }
            } else {
                const municipalities = data['Municipalities'].split(',')
                for (const municipality of municipalities) {
                    await this.page.getByRole('combobox', {name: UI.MUNICIPALITIES_LABEL}).click();
                    await this.page.getByRole('option', {name: municipality}).click();
                    await this.page.getByRole('combobox', {name: UI.MUNICIPALITIES_LABEL}).press('Tab');
                }
            }
        }
    }

    async openMoreInMaps(name: string) {
        await this.moreButtonInMap(name).click();
    }

    async fillLayerForm(layerData: any) {
        if (layerData.Name !== undefined) await this.mapItemsListLayersLocator.getByRole('textbox', {name: 'Name'}).fill(layerData.Name);
        if (layerData['DataLayers'] !== undefined) {
            await this.mapItemsListLayersLocator.getByRole('combobox', {name: UI.DATALAYERS_LABEL}).click();
            if (layerData['DataLayers'] === '') {
                if (await this.clearButton(UI.DATALAYERS_LABEL).isVisible()) {
                    await this.clearButton(UI.DATALAYERS_LABEL).click();
                } else {
                    await this.mapItemsListLayersLocator.getByRole('combobox', {name: UI.DATALAYERS_LABEL}).press('Tab');
                }
            } else {
                await this.page.getByRole('combobox', {name: UI.DATALAYERS_LABEL}).fill(layerData['DataLayers']);
                await this.page.getByRole('option', {name: layerData['DataLayers'], exact: true}).click();
            }
        }
        if (layerData['Type'] !== undefined) {
            await this.page.getByRole('combobox', {name: UI.TYPE_LABEL, exact: true}).first().click();
            if (layerData['Type'] === '') {
                if (await this.clearButton(UI.TYPE_LABEL).first().isVisible()) {
                    await this.clearButton(UI.TYPE_LABEL).first().click();
                }
            } else {
                await this.page.getByRole('combobox', {name: UI.TYPE_LABEL, exact: true}).first().fill(layerData['Type']);
                await this.page.getByRole('option', {name: layerData['Type'], exact: true}).first().click();
            }

        }
        if (layerData.Font !== undefined) {
            await this.page.getByRole('combobox', {name: UI.FONT, exact: true}).click();
            if (layerData.Font === '') {
                if (await this.clearButton(UI.FONT).isVisible()) {
                    await this.clearButton(UI.FONT).click();
                }
            } else {
                await this.page.getByRole('combobox', {name: UI.FONT, exact: true}).fill(layerData.Font);
                await this.page.getByRole('option', {name: layerData.Font, exact: true}).click();
            }

        }
        if (layerData['Field Name'] !== undefined) {
            await this.mapItemsListLayersLocator.getByRole('textbox', {name: 'Field Name'}).fill(layerData['Field Name']);
        }

        if (layerData['Color'] !== undefined && layerData['Color'] !== '') {
            await this.mapItemsListLayersLocator.locator('[name="configuration.color_default"]').locator('..').click();
            if (!await this.layoutDefaultColorPickerLocator.getByText('Hex', {exact: true}).isVisible()) {
                await this.mapItemsListLayersLocator.locator('[name="configuration.color_default"]').locator('..').click();
            }
            await expect(this.layoutDefaultColorPickerLocator.locator('div').filter({hasText: /^Hex$/}).getByRole('textbox')).toBeVisible();
            await this.layoutDefaultColorPickerLocator.locator('div').filter({hasText: /^Hex$/}).getByRole('textbox').fill(layerData.Color);
            await this.page.getByRole('button', {name: 'Ok'}).click();
        }
        if (layerData['Color Type'] !== undefined) {
            await this.colorBox.getByRole('combobox', {name: UI.COLOR_TYPE_LABEL}).last().click();
            await this.colorBox.getByRole('combobox', {name: UI.COLOR_TYPE_LABEL}).last().fill(layerData['Color Type']);
            await this.page.getByRole('option', {name: layerData['Color Type'], exact: true}).click()

        }
        if (layerData['Color Field Name'] !== undefined) {
            await this.colorBox.getByRole('textbox', {name: 'Field Name'}).fill(layerData['Color Field Name']);
        }

        if (layerData.Category !== undefined) {
            await this.page.getByRole('button', {name: '<>'}).click();
            await this.page.getByRole('textbox', { name: '{"category": "#colour"}' }).fill(layerData.Category);
            await this.page.getByRole('button', { name: 'Submit' }).click();
        }
        if (layerData.Opacity !== undefined) await this.mapItemsListLayersLocator.getByRole('spinbutton', {name: UI.OPACITY_LABEL}).fill(layerData.Opacity);

        if (layerData.Min !== undefined) {
            await this.colorBox.getByRole('spinbutton', {name: 'Min'}).fill(layerData.Min);
        }
        if (layerData['Min Color'] !== undefined && layerData['Min Color']  !== '') {
            await this.mapItemsListLayersLocator.locator('[name="configuration.color_default"]').locator('..').click();
            if (!await this.layoutDefaultColorPickerLocator.getByText('Hex', {exact: true}).isVisible()) {
                await this.mapItemsListLayersLocator.locator('[name="configuration.color_default"]').locator('..').click();
            }
            await expect(this.layoutDefaultColorPickerLocator.locator('div').filter({hasText: /^Hex$/}).getByRole('textbox')).toBeVisible();
            await this.layoutDefaultColorPickerLocator.locator('div').filter({hasText: /^Hex$/}).getByRole('textbox').fill(layerData['Min Color']);
            await this.page.getByRole('button', {name: 'Ok'}).click();
        }
        if (layerData.Max !== undefined) {
            await this.colorBox.getByRole('spinbutton', {name: 'Max'}).fill(layerData.Max);
        }

        if (layerData['Max Color'] !== undefined && layerData['Max Color']  !== '') {
            await this.mapItemsListLayersLocator.locator('[name="configuration.color_maxColor"]').locator('..').click();
            if (!await this.layoutMaxColorPickerLocator.getByText('Hex', {exact: true}).isVisible()) {
                await this.mapItemsListLayersLocator.locator('[name="configuration.color_maxColor"]').locator('..').click();
            }
            await expect(this.layoutMaxColorPickerLocator.locator('div').filter({hasText: /^Hex$/}).getByRole('textbox')).toBeVisible();
            await this.layoutMaxColorPickerLocator.locator('div').filter({hasText: /^Hex$/}).getByRole('textbox').fill(layerData['Max Color']);
            await this.page.getByRole('button', {name: 'Ok'}).click();
        }
        if (layerData.interactive) {
            if (layerData.interactive === 'true') await this.interactiveSwitchLocator.check();
            if (layerData.interactive === 'false') await this.interactiveSwitchLocator.uncheck();
        }
    }

    async fillAddingLayerToMapForm(data: any) {
        for (const layerData of data) {
            await this.addLayerToMapButton.click();
            await this.fillLayerForm(layerData);
            await this.page.waitForLoadState('networkidle');
            await this.page.getByRole('button', {name: UI.CONFIRM_BUTTON_TEXT}).click();
        }
    }

    async fillPlotForm(data: any) {
        if (data['DataLayers'] !== undefined) {
            await this.mapItemsListPlotsLocator.getByRole('combobox', {name: UI.DATALAYERS_LABEL}).click();
            if (data['DataLayers'] === '') {
                if (await this.clearButton(UI.DATALAYERS_LABEL).isVisible()) {
                    await this.clearButton(UI.DATALAYERS_LABEL).click();
                } else {
                    await this.mapItemsListPlotsLocator.getByRole('combobox', {name: UI.DATALAYERS_LABEL}).press('Tab');
                }
            } else {
                await this.page.getByRole('combobox', {name: UI.DATALAYERS_LABEL}).fill(data['DataLayers']);
                await this.page.getByRole('option', {name: data['DataLayers'], exact: true}).click();
            }
        }
        if (data['Plot'] !== undefined) {
            await this.mapItemsListPlotsLocator.getByRole('combobox', {name: UI.PLOT_LABEL}).click();
            if (data['Plot'] === '') {
                if (await this.clearButton(UI.PLOT_LABEL).isVisible()) {
                    await this.clearButton(UI.PLOT_LABEL).click();
                } else {
                    await this.mapItemsListPlotsLocator.getByRole('combobox', {name: UI.PLOT_LABEL}).press('Tab');
                }
            } else {
                await this.page.getByRole('combobox', {name: UI.PLOT_LABEL}).fill(data['Plot']);
                await this.page.getByRole('option', {name: data['Plot'], exact: true}).click();
            }
        }
    }

    async fillAddingPlotToMapForm(data: any) {
        for (const row of data) {
            await this.addPlotToMapButton.click();
            await this.fillPlotForm(row);
            await this.page.getByRole('button', {name: UI.CONFIRM_BUTTON_TEXT}).click();
            await this.page.waitForLoadState('networkidle');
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

    async openKanbanMapDetails(name: string, shouldMapBeDisplayed = true) {
        await this.mapItemLocator(name).getByRole('button', {name: 'Open'}).click();
        if (shouldMapBeDisplayed) {
            await this.waitForZoomToStartChanging();
            await this.waitForZoomToNotChange()
        }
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
        await expect(this.mapVisualisationForm.getByRole('textbox', {name: UI.NAME_LABEL})).toBeDisabled();
        await expect(this.mapVisualisationForm.getByRole('textbox', {name: UI.DESCRIPTION_LABEL})).toBeDisabled();
    }

    async captureMapScreenshot() {
        this.initialMapScreenshot = await this.mapLocator.screenshot();
    }

    async verifyMapHasChanged() {
        if (!this.initialMapScreenshot) {
            throw new Error('No initial screenshot captured. Call captureMapScreenshot() first.');
        }

        const currentScreenshot = await this.mapLocator.screenshot();
        await compareImages(this.initialMapScreenshot, currentScreenshot, false, 20)
        //
        // expect(Buffer.compare(this.initialMapScreenshot, currentScreenshot)).not.toBe(0);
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
        const mapTrackingSelector = '[data-testid="map-tracking-button"]';
        await this.page.addStyleTag({
            content: `${mapTrackingSelector} { display: none !important; }`
      });
  
        await expect(this.mapCompareLocator).toHaveCount(2)
        await this.waitForZoomToNotChange()
        await this.waitForZoomToNotChange(1)
        const leftMap = await this.mapCompareLocator.nth(0).screenshot();
        const rightMap = await this.mapCompareLocator.nth(1).screenshot();

        await compareImages(leftMap, rightMap, !isNotSame, 50)
    }

    async compareClickButton(buttonName: string, leftOrRight: string) {
        const buttonsLocator = this.page.getByTestId('map-toolbar-side-by-side').nth(leftOrRight === 'right' ? 1 : 0)
        await buttonsLocator.getByRole('button', {name: buttonName}).click()
    }

    async clickZoomButton(option: string) {
        await this.zoomButton(option).click();
    }

    async checkZoomValue(value: string) {
        await expect(this.mapZoomValue).toContainText(value);
    }

    async moveMap(direction: string) {
        const horizontal = direction === 'left' ? -100 : direction === 'right' ? 100 : 0;
        const vertical = direction === 'up' ? -100 : direction === 'down' ? 100 : 0;
        const box = await this.mapLocator.boundingBox();
        await this.mapLocator.hover();
        await this.page.mouse.down();
        await this.page.mouse.move(box.x + box.width / 2 + horizontal, box.y + box.height / 2 + vertical, {steps: 10})
        await this.page.waitForTimeout(100)
        await this.page.mouse.up();
    }

    async rotateMap(direction: 'left' | 'right') {
        const directionButton = direction === 'left' ? 'ArrowLeft' : 'ArrowRight'
        await this.mapLocator.click()
        await this.mapLocator.press('Shift+' + directionButton, {delay: 100})
    }

    async pitchMap(direction: 'up' | 'down') {
        const vertical = direction === 'up' ? -100 : direction === 'down' ? 100 : 0;
        await this.mapLocator.click()
        const box = await this.mapLocator.boundingBox();
        await this.mapLocator.hover();
        await this.page.mouse.down({button: 'right'});
        await this.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + vertical, {steps: 10})
        await this.page.waitForTimeout(100)
        await this.page.mouse.up();
    }

    async addRemoveMunicipality(action: 'add' | 'remove', name: string) {
        if (action === 'add') {
            await this.page.getByRole('combobox', {name: UI.MUNICIPALITIES_LABEL}).click();
            await this.page.getByRole('option', {name: name}).click();
            await this.page.getByRole('combobox', {name: UI.MUNICIPALITIES_LABEL}).press('Tab');
        } else {
            const buttonLocator = this.page.getByRole('button', {name})
            await buttonLocator.scrollIntoViewIfNeeded();
            const box = await buttonLocator.boundingBox();
            await buttonLocator.click({position: {x: box.width - 10, y: box.height - 10}});
        }
    }

    async clickMapPosition(positionX: number, positionY: number) {
        await this.page.getByRole('region', {name: 'Map'}).click({
            position: {
                x: positionX,
                y: positionY
            }
        });
    }

    async checkMapDetails(isDisplayed: boolean, isMapElementVisible: boolean = false) {
        if (isDisplayed) {
            await expect(this.page.getByTestId('map-details')).toBeVisible();
            if (isMapElementVisible) {
                await expect(this.page.getByRole('button', {name: 'Map elements'})).toBeVisible();
                await expect(this.page.getByRole('columnheader', {name: 'Value'})).toBeVisible();
                await expect(this.page.getByRole('columnheader', {name: 'Property'})).toBeVisible();
            }
        } else {
            await expect(this.page.getByTestId('map-details')).not.toBeVisible();
        }
    }

    async verifyMapSummaryDetails(data: any) {
        await expect(this.page.getByRole('heading', {name: 'Map Summary'})).toBeVisible();
        for (const value of Object.values(data)) {
            await expect.soft(this.page.getByRole('paragraph').filter({hasText: value as string})).toBeVisible();
        }
    }

    async verifyMapSummaryDetailsFor(data: any, dataType: string) {
        await expect(this.page.getByRole('heading', {name: 'Map Summary'})).toBeVisible();
        const validationTestId = `map-summary-${dataType.toLowerCase()}`
        await expect(this.page.getByTestId(validationTestId)).toBeVisible();

        const headers = await this.page.getByTestId(validationTestId).getByRole('columnheader').allTextContents();


        for (const rowData of data) {
            const allRows = await this.page.getByTestId(validationTestId).getByRole('row').all();
            let foundMatch = false;

            for (const row of allRows) {
                let rowMatches = true;

                for (const [columnName, value] of Object.entries(rowData)) {
                    const columnIndex = headers.indexOf(columnName);
                    if (columnIndex !== -1) {
                        const cellLocator = row.getByRole('gridcell').nth(columnIndex);

                        try {
                            if (columnName === 'Interactive') {
                                const testId = (value as string).toLowerCase() === 'yes' ? 'interactive-on' : 'interactive-off';
                                await expect(cellLocator.getByTestId(testId)).toBeVisible({timeout: 1000});
                            } else {
                                await expect(cellLocator).toHaveText(value as string, {timeout: 1000});
                            }
                        } catch {
                            rowMatches = false;
                            break;
                        }
                    }
                }

                if (rowMatches) {
                    foundMatch = true;
                    break;
                }
            }
            expect.soft(foundMatch, `${dataType} - There is no row with data: ${JSON.stringify(rowData)}`).toBe(true);
        }
    }


}
