import {Locator, Page} from '@playwright/test';

export class CommonPage {
    readonly page: Page;
    readonly button: (name: string) => Locator;


    constructor(page: Page) {
        this.page = page;
        this.button = (name: string) => page.getByRole('button', {name});

    }

    async clickButton(name: string) {
        await this.button(name).click();
    }
}