import {Locator, Page, expect} from '@playwright/test';


export class CommonPage {
    readonly page: Page;
    readonly button: (name: string) => Locator;
    readonly errorCode: Locator;
    readonly menuLocator: Locator;
    readonly userMenuLocator: Locator;
    readonly logoutDialog: Locator;
    readonly sidebarLocator: Locator;

    constructor(page: Page) {
        this.page = page;
        this.button = (name: string) => page.getByRole('button', {name});
        this.errorCode = page.getByText(/Error Code:/)
        this.menuLocator = page.getByRole('menu');
        this.userMenuLocator = page.getByTestId('AccountCircleOutlinedIcon');
        this.logoutDialog = page.getByRole('dialog');
        this.sidebarLocator = page.locator('#sidebar');
    }

    async clickButton(name: string) {
        await this.button(name).click();
    }

    async clickMenuItem(name: string) {
        await this.page.getByRole('menuitem', {name}).click();
    }

    async errorPageDisplayed() {
        await expect(this.errorCode).toBeVisible();
    }

    async openUserMenu() {
        await this.userMenuLocator.click();
        await expect(this.menuLocator).toBeVisible()
    }

    async logoutDialogDisplayed() {
        await expect(this.logoutDialog).toBeVisible();
        await expect(this.logoutDialog.getByRole('heading')).toContainText('Log out')
    }

    async sidebarNavigateTo(name: string) {
        await this.sidebarLocator.getByRole('link', {name}).click();
    }
}