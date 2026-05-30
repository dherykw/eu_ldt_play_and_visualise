// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 *   Blanca Conceiçao San frutos
 *   Fernando Navarro Páez
 */
import {Locator, Page, expect} from "@playwright/test";
import {fileURLToPath} from "url";
import {dirname} from "path";

// @ts-ignore
const __filename = fileURLToPath(import.meta.url);
export const __dirname = dirname(__filename);

export const UI_REQ_LABEL_SUFFIX = " *"

const UI = {
    FILTER_TOGGLE_BUTTON: "toggle filters",
    CLEAR_BUTTON_LABEL: "Clear",
    ERROR_CODE_PREFIX: "Error Code:",
    LOGOUT_HEADING: "Log out",
    FILTER_SEARCH_LABEL: "Search",
    FORBIDDEN_ERROR_TEXT: "Error Code: 403",
    FORBIDDEN_HEADING: "Oops! It seems you don't have permission to access.",
    KANBAN_CONTAINER: "map-grid-container"
} as const;

type AlertType = "success" | "error" | "warning" | "info";

export class CommonPage {
    readonly page: Page;
    readonly button: (name: string) => Locator;
    readonly errorCode: Locator;
    readonly menuLocator: Locator;
    readonly userMenuLocator: Locator;
    readonly logoutDialog: Locator;
    readonly sidebarLocators: Locator;
    readonly alertLocator: (type: AlertType) => Locator;
    readonly alertDialog: Locator;
    readonly dialogLocator: Locator;
    readonly toolbar: Locator;
    readonly filterButton: Locator;
    readonly filterContainer: Locator;
    readonly rowWithName: (name: string) => Locator;
    readonly moreButtonInRowName: (name: string) => Locator;
    readonly logoIconLocator: Locator
    readonly logInLocator: Locator;
    readonly spinButtonLocator: (name: string) => Locator;
    readonly clearButton: (label: string) => Locator;
    readonly mainPageArticle: Locator;

    constructor(page: Page) {
        this.page = page;
        this.button = (name: string) => page.getByRole("button", {name, exact: true}).first();
        this.errorCode = page.getByText(new RegExp(UI.ERROR_CODE_PREFIX));
        this.menuLocator = page.getByRole("menu");
        this.toolbar = page.getByTestId("toolbar");
        this.userMenuLocator = this.toolbar.getByTestId("account-button");
        this.logoutDialog = page.getByRole("dialog");
        this.sidebarLocators = page.getByTestId(/_sidebar_link|mapsbar_link/);
        this.alertLocator = (type: string) => page.getByTestId(`pv-snackbar-${type}`);
        this.dialogLocator = page.getByRole("dialog");
        this.alertDialog = page.getByTestId(/pv-snackbar-/);
        this.filterButton = page.getByRole("button", {name: UI.FILTER_TOGGLE_BUTTON});
        this.filterContainer = page.getByTestId("filter-container");
        this.rowWithName = (name: string) => this.page.getByRole("row")
            .filter({hasText: name});
        this.moreButtonInRowName = (name: string) => this.rowWithName(name)
            .first()
            .locator("[id^=\"long-button-\"]");
        this.logoIconLocator = page.getByTestId('eu-ldt-toolbox');
        this.spinButtonLocator = (name: string) => this.page.getByRole("spinbutton", {name: name});
        this.clearButton = (label: string) => this.page.getByRole('region').filter({hasText: new RegExp(label)}).getByRole('button', {name: UI.CLEAR_BUTTON_LABEL})
        this.mainPageArticle = page.getByTestId('main-page-article')
        this.logInLocator = page.getByRole('button', { name: 'Cookie Preferences' });
    }

    async clickButton(name: string) {
        await this.page.waitForLoadState('networkidle')
        await this.button(name)
            .click();
    }

    async clickButtonInDialog(name: string) {
        await this.page.waitForLoadState('networkidle')
        await this.dialogLocator.getByRole("button", {name}).first()
            .click();
    }


    async clickMenuItem(name: string) {
        await this.page.getByRole("menuitem", {name})
            .click();
    }

    async errorPageDisplayed() {
        await expect(this.errorCode)
            .toBeVisible();
    }

    async openUserMenu() {
        await this.userMenuLocator.click();
        await expect(this.menuLocator)
            .toBeVisible();
    }

    async logoutDialogDisplayed() {
        await expect(this.logoutDialog)
            .toBeVisible();
        await expect(this.logoutDialog.getByRole("heading"))
            .toContainText(UI.LOGOUT_HEADING);
    }

    async sidebarNavigateTo(name: string) {
        await this.sidebarLocators.filter({hasText: name})
            .click();
        await this.page.waitForLoadState("networkidle");
    }

    async errorMessageUnderFieldAppear(message: string) {
        await this.page.waitForLoadState("networkidle");
        await expect(this.page.getByText(message).first())
            .toBeVisible();
    }

    async alertDisplayed(type: AlertType, message: string, visible: boolean = true) {
        const locator = this.alertLocator(type)
            .filter({hasText: message})
            .first();
        if (visible) {
            await expect(locator)
                .toBeVisible({timeout: 20000});
        } else {
            await expect(locator)
                .not
                .toBeVisible();
        }
    }

    async errorMessageCheck(message: string) {
        await expect(this.mainPageArticle.getByText(message)).toBeVisible()
    }


    async verifyItemIsInList(name: string, visible: boolean = true) {
        if (visible) {
            await expect(this.page.getByRole("gridcell", {name})
                .first())
                .toBeVisible();
        } else {
            await expect(this.page.getByRole("gridcell", {name})
                .first())
                .not
                .toBeVisible();
        }
    }

    async dialogDisplayed(message: string, visible: boolean = true) {
        if (visible) {
            await expect(this.dialogLocator)
                .toBeVisible();
            await expect(this.dialogLocator)
                .toContainText(message);
            await this.page.waitForTimeout(500)
        } else {
            await expect(this.dialogLocator)
                .not
                .toBeVisible();
        }
    }

    async closeAlertDialog() {
        await this.alertDialog.getByRole("button")
            .click();
    }

    async setFilterWith(name: string, skipCheck: boolean = false) {
        await this.page.waitForLoadState("networkidle");
        if (!await this.page.getByRole("grid").isVisible()) await this.page.waitForTimeout(500);
        await this.filterContainer.getByRole("textbox", {name: UI.FILTER_SEARCH_LABEL})
            .fill(name);
        await this.filterContainer.getByRole("textbox", {name: UI.FILTER_SEARCH_LABEL})
            .press('Enter');

        await this.page.waitForLoadState("networkidle");

        if (!skipCheck) {
            if (await this.page.getByTestId(UI.KANBAN_CONTAINER).isVisible()) {
                await expect(this.page.getByLabel(name).first()).toBeVisible({timeout: 5000});
            } else {
                await expect(this.page.getByRole('gridcell', { name }).first()).toBeVisible({timeout: 5000});
            }
        }
        await this.page.waitForTimeout(1000);
    }

    async openMoreInTable(name: string, expectedMenuItems = true) {
        await this.page.waitForLoadState("networkidle");
        await this.moreButtonInRowName(name)
            .click();
        await this.page.waitForTimeout(500);
        if (await this.page.getByRole("menuitem").count() < 1 && expectedMenuItems) {
            await this.page.waitForTimeout(500);
            await this.moreButtonInRowName(name)
                .click();
        }
        await this.page.waitForLoadState("networkidle");
    }

    async nameInList(name: string, visible: boolean = true) {
        if (visible) {
            await expect(this.rowWithName(name))
                .toBeVisible();
        } else {
            await expect(this.rowWithName(name))
                .not
                .toBeVisible();
        }
    }

    async verifyTitlePage(titleName: string) {
        await expect(this.page)
            .toHaveTitle(new RegExp(titleName));
    }

    async noPermissionAppear() {
        await expect.soft(this.page.getByText(UI.FORBIDDEN_ERROR_TEXT)).toBeVisible();
        await expect.soft(this.page.getByRole("heading", {name: UI.FORBIDDEN_HEADING})).toBeVisible();
    }

    async openComboBoxWithName(name: string) {
        await this.page.getByRole("combobox", {name})
            .click();
    }

    async buttonIsDisabled(buttonLocator: Locator, isDisabled: boolean) {
        if (isDisabled) {
            await expect(buttonLocator).toBeDisabled()
        } else {
            await expect(buttonLocator).toBeEnabled()
        }
    }

    async checkMenuItemIsVisible(name: string, isVisible: boolean = true) {
        if (isVisible) {
            await expect(this.page.getByRole("menuitem", {name})).toBeVisible()
        } else {
            await expect(this.page.getByRole("menuitem", {name})).not.toBeVisible()
        }
    }

    async selectRadioButton(name: string) {
        await this.page.getByRole("radio", {name})
            .click();
    }
}
