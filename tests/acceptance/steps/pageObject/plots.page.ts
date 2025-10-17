import {expect, Locator, Page} from "@playwright/test";
import {CommonPage} from "./common.page";


export class PlotsPage extends CommonPage {
    readonly plotsForm: Locator;
    readonly plotTypeLocator: Locator;

    constructor(page: Page) {
        super(page);
        this.plotsForm = page.getByTestId("plots-form");
        this.plotTypeLocator = page.getByTestId("plot-type");
    }


    async selectPlotType(type: string) {
        await this.plotTypeLocator.select(type)
    }

    async formForPlotType(type: string) {
        await expect(this.plotTypeLocator).toHaveValue(type)
        switch (type) {
            case "Point":
                await expect(this.plotTypeLocator).toHaveValue('TODO')
                break;

            default:
                throw Error(`Form for plot type ${type} is not implemented`)
        }
    }

    async fillPlotDetails(data: any) {
        if (data.Name !== undefined) await this.page.getByRole('textbox', {name: 'Name'}).fill(data.Name);
        if (data['Association Type'] !== undefined) {
            await this.page.getByRole('combobox', {name: 'Association Type'}).click();
            await this.page.getByRole('option', {name: data['Association Type']}).click();
        }
    }

    async fillPlotOptions(data: any) {

    }

}
