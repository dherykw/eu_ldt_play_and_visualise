import {Locator, Page, expect} from '@playwright/test';
import {CommonPage} from "./common.page";


export class LoginPage extends CommonPage {
    readonly usernameLocator: Locator;
    readonly passwordLocator: Locator;
    readonly errorMessageLocator: Locator;

    constructor(page: Page) {
        super(page);
        this.usernameLocator = page.getByRole('textbox', {name: 'username'});
        this.passwordLocator = page.getByRole('textbox', {name: 'password'});
        this.errorMessageLocator = page.locator('#username-error');

    }

    async loginPageDisplayed(){
        await expect(this.usernameLocator).toBeVisible()
        await expect(this.passwordLocator).toBeVisible()
    }

    async fillLoginDetails(username: string) {
        await this.usernameLocator.fill(username);
        const userPassword = process.env[username.toUpperCase()] || 'InvalidPassword';
        await this.passwordLocator.fill(userPassword);
    }

    async errorMessageDisplayed(errorMessage: string) {
        await expect(this.errorMessageLocator).toContainText(errorMessage);
    }


}