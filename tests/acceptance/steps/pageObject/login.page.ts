// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 *   Fernando Navarro Páez
 */
import {Locator, Page, expect} from "@playwright/test";
import {CommonPage} from "./common.page";
import {validateSchema} from "../../../contract/schemaValidation";
import * as fs from "fs";
import {fileURLToPath} from "url";
import {dirname} from "path";

// @ts-ignore
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const UI = {
    PASSWORD_LABEL: "password",
    PLAY_AND_VISUALIZE_LINK_TEXT_PARTIAL: "Play & Visualise",
    ACCEPT_BUTTON: "Accept",
    ACCEPT_AND_CONTINUE_BUTTON: "Accept and continue",
    SIGN_IN_BUTTON: "Sign In"
} as const;

export class LoginPage extends CommonPage {
    readonly usernameLocator: Locator;
    readonly passwordLocator: Locator;
    readonly errorMessageLocator: Locator;
    readonly playAndVisualizeLinkLocator: Locator;
    readonly toolsButtonLocator: Locator;
    readonly toolNameLocator: (name: string) => Locator;
    readonly informationIconLocator: Locator;
    readonly acceptAndContinueButtonLocator: Locator;

    constructor(page: Page) {
        super(page);
        this.usernameLocator = page.locator("#username-label");
        this.passwordLocator = page.getByRole("textbox", {name: UI.PASSWORD_LABEL});
        this.errorMessageLocator = page.locator("#username-error");
        this.playAndVisualizeLinkLocator = page.getByRole("button", {name: UI.PLAY_AND_VISUALIZE_LINK_TEXT_PARTIAL});
        this.toolsButtonLocator = page.getByTestId('tools-button')
        this.toolNameLocator = (name: string) => page.getByTestId(`app-link-${name}`);
        this.informationIconLocator = page.getByTestId('InfoOutlinedIcon');
        this.acceptAndContinueButtonLocator = page.getByRole("button", {name: UI.ACCEPT_AND_CONTINUE_BUTTON});
    }

    async fillLoginDetails(username: string) {
        await this.usernameLocator.fill(username);
        const userPassword = process.env[username.toUpperCase()] || "InvalidPassword";
        await this.passwordLocator.fill(userPassword);
    }

    async errorMessageDisplayed(errorMessage: string) {
        await expect(this.errorMessageLocator)
            .toContainText(errorMessage);
    }

    async acceptInformationOnLogin() {
        if (await this.informationIconLocator.isVisible() && await this.page.getByRole("button", {name: UI.ACCEPT_BUTTON}).isVisible()) {
            await this.page.getByRole("button", {name: UI.ACCEPT_BUTTON}).click()
        }
    }

    async acceptCookiesIfVisible() {
        try {
            await this.acceptAndContinueButtonLocator.waitFor({ state: 'visible', timeout: 5000 });
            await this.acceptAndContinueButtonLocator.click();
        } catch {
            // Button not visible, continue without action
        }
    }

    async loginWithSchemaValidation() {
        const requestPromise = this.page.waitForRequest(request =>
            request.url()
                .includes("realms/LDT/login-actions/") &&
            request.method() === "POST"
        );
        const requestGetTools = this.page.waitForRequest(request =>
            request.url()
                .includes("api/getTools") &&
            request.method() === "GET"
        );
        const loginSchema = JSON.parse(fs.readFileSync(__dirname + "/../../../contract/schemas/login.json", "utf8"));
        await this.button(UI.SIGN_IN_BUTTON)
            .click();
        await this.acceptInformationOnLogin()
        const request = await requestPromise;
        const loginData = await request.postDataJSON();
        const schemaError = validateSchema(loginData, loginSchema);
        expect(schemaError)
            .toBeUndefined();
        const getToolsSchema = JSON.parse(fs.readFileSync(__dirname + "/../../../contract/schemas/getTools.json", "utf8"));

        const requestGetToolsResponse = await requestGetTools;
        const schemaErrorGetTools = validateSchema(await requestGetToolsResponse.postDataJSON(), getToolsSchema);
        expect(schemaErrorGetTools)
            .toBeUndefined();
    }

    async verifyUserIsLoggedIn(login: boolean, titleName?: string) {
        if (login) {
            await expect(this.logoIconLocator)
                .toBeVisible();
            await expect(this.playAndVisualizeLinkLocator)
                .toBeVisible();
        } else {
            await expect(this.logoIconLocator)
                .not
                .toBeVisible();
            await expect(this.playAndVisualizeLinkLocator)
                .not
                .toBeVisible();
        }
        if (titleName) {
            await this.verifyTitlePage(titleName);
        }
    }

    async checkToolsButtonVisibility(isVisible: boolean) {
        if (isVisible) {
            await expect(this.toolsButtonLocator)
                .toBeVisible();
        } else {
            await expect(this.toolsButtonLocator)
                .not
                .toBeVisible();
        }
    }

    async selectToolFromList(toolName: string) {
        await this.toolNameLocator(toolName).click()
    }
}
