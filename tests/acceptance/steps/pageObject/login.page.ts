import {Locator, Page, expect} from '@playwright/test';
import {CommonPage} from "./common.page";
import * as _ from "lodash";
import {validateSchema} from "../../../contract/schemaValidation";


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
        let loginData = {}
        this.page.on('request', request =>{
            if(_.includes(request.url(), 'realms/LDT/login-actions/') && request.method() === 'POST'){
                loginData = request.postDataJSON()
            }
        })
        const loginSchema = require('../../../contract/schemas/login.json');
        await this.button('Sign In').click();
        const schemaError = validateSchema(loginData, loginSchema);
        expect(schemaError).toBeUndefined();
    }

}