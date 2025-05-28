import {Locator, Page, expect} from '@playwright/test';
import {CommonPage} from "./common.page";
import {validateSchema} from "../../../contract/schemaValidation";
import * as fs from "fs";
import { fileURLToPath } from 'url';
import { dirname } from 'path';

// @ts-ignore
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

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

    async loginWithSchemaValidation() {
        const requestPromise = this.page.waitForRequest(request =>
            request.url().includes('realms/LDT/login-actions/')&&
            request.method() === 'POST'
        );
        const loginSchema = JSON.parse(fs.readFileSync(__dirname + '/../../../contract/schemas/login.json', 'utf8'))
        await this.button('Sign In').click();
        const request = await requestPromise;
        const loginData = await request.postDataJSON();
        const schemaError = validateSchema(loginData, loginSchema);
        expect(schemaError).toBeUndefined();
    }

    // async test(name: string) {
    //
    //     const requestPromise = this.page.waitForRequest(request =>
    //         _.includes(request.url(), 'realms/LDT/login-actions/') &&
    //         request.method() === 'POST'
    //     );
    //     await loginPage.clickButton('Sign In');
    //
    //     const response = await requestPromise;
    //     const responseBody = await response.body();
    //     const schema = require('../../contract/schemas/cookiePolicy.json');
    //     let parsedBody:any;
    //     if (Buffer.isBuffer(responseBody)) {
    //         parsedBody = JSON.parse(decodeBuffer(responseBody));
    //     } else {
    //         parsedBody = responseBody;
    //     }
    //     const schemaError = validateSchema(parsedBody, schema);
    //     expect(schemaError).toBeUndefined();
    // }
}