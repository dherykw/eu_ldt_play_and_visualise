import {expect} from '@playwright/test';
import {createBdd} from 'playwright-bdd';
import {LoginPage} from "./pageObject/login.page";

const {Given, When, Then} = createBdd();

Given('I am on home page', async ({page}) => {
    await page.goto('http://localhost:5173/');
});

Given('I fill credentials for {string} User and Login', async ({page}, username: string) => {
    const loginPage = new LoginPage(page);
    await loginPage.fillLoginDetails(username);
    await loginPage.clickButton('Sign In');
});

Then('I see in title {string}', async ({page}, keyword) => {
    await expect(page).toHaveTitle(new RegExp(keyword));
});

Then('the home page is opened', async ({page}) => {
    await expect(page).toHaveURL(/localhost:5173/);
});

Then('I should see error message {string}', async ({page}, message: string) => {
    const loginPage = new LoginPage(page);
    await loginPage.errorMessageDisplayed(message)
});
