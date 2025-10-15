import {Locator, Page} from "@playwright/test";
import {CommonPage} from "./common.page";


export class PlotsPage extends CommonPage {
    readonly plotsForm: Locator;


    constructor(page: Page) {
        super(page);
        this.plotsForm = page.getByTestId("plots-form");

    }

}
