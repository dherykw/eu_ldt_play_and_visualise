// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 *   Fernando Navarro Páez
 */
import {expect} from "@playwright/test";
import {LoginPage} from "./pageObject/login.page";
import {Given, When, Then, Before} from "../support/hooks";
import {blockResponses, mockPolicy, checkAxeIfTagged} from "../support/commonFunctions";
import {returnGeneratedToken} from "../support/generateToken";

const homePageUrl = process.env.HOME_URL || "http://localhost:5173/";
let loginPage: LoginPage;
let newPagePromise: Promise<any>;
Before(async ({page}) => {
    loginPage = new LoginPage(page);
});

Given(/I (try to |)open home page/, async ({page}) => {
    await page.goto(homePageUrl);
    await page.waitForLoadState("networkidle");
    if (await page.getByRole('button', {name: 'Continue'}).isVisible()) {
        await page.getByRole("button", {name: "Continue"}).click()
    }
});

Given("I fill credentials for {string} User and Login", async ({page, $tags}, username: string) => {
    await loginPage.fillLoginDetails(username);
    await mockPolicy(page)
    const isContractTest = $tags.some(tag => tag === "@contract");
    if (isContractTest) {
        await loginPage.loginWithSchemaValidation();
    } else {
        await loginPage.clickButton("Sign In");
    }
    await loginPage.acceptInformationOnLogin()
});

Then("I see in title {string}", async ({}, titleName) => {
    await loginPage.verifyTitlePage(titleName);
});

Then("the home page is opened", async ({page}) => {
    await loginPage.verifyUserIsLoggedIn(true);
    await expect(page)
        .toHaveURL(new RegExp(homePageUrl));
    await checkAxeIfTagged(page, { force: true });
    await page.context()
        .storageState({path: ".auth/auth.json"});
});

Then("I should see login error message {string}", async ({}, message: string) => {
    await loginPage.errorMessageDisplayed(message);
});

Given("the redirection is unreachable", async ({page}) => {
    await blockResponses(page, /api\/auth\/login-url/);
});

When("I open user menu", async ({}) => {
    await loginPage.openUserMenu();
});

Then("I can see logout dialog", async ({}) => {
    await loginPage.logoutDialogDisplayed();
});

When("I confirm logout", async ({}) => {
    await loginPage.clickButton("Yes, log out ");
});

Then("I am logged out", async ({}) => {
    await loginPage.verifyUserIsLoggedIn(false);
});

Given("I am logged in( as admin)( as technician)( as user)", async ({page, $step}) => {
    await mockPolicy(page)
    let userName = "tool1_user"
    if ($step.title.includes('admin')) userName = "tool1_admin"
    if ($step.title.includes('technician')) userName = "tool1_technician"
    if ($step.title.includes('user')) userName = "tool1_user"
    let userPassword = process.env[userName.toUpperCase()] || `${userName}_invalid_password`;
    if ($step.title.includes('as no access user')) {
        userName = "tool1_noaccess"
        userPassword = process.env.TOOL1_NOACCESS || ''
    }
    const tokens = await returnGeneratedToken(userName, userPassword)
    if (!tokens) {
        throw new Error(`Failed to generate token for user: ${userName}`);
    }
    await page.context().addCookies([
        {
            name: "access_token",
            value: tokens.access_token,
            domain: "localhost",
            path: "/"
        },
        {
            name: "refresh_token",
            value: tokens.refresh_token,
            domain: "localhost",
            path: "/"
        },
        {
            name: "id_token",
            value: tokens.id_token,
            domain: "localhost",
            path: "/"
        }
    ]);
    await page.goto(`${homePageUrl}?auth=success`);
    await page.waitForResponse(response =>
        response.url().includes('cookies') && response.status() === 200
    );
    await loginPage.acceptCookiesIfVisible();
});

Then('I should( not) see Tool menu button', async ({$step}) => {
    await loginPage.checkToolsButtonVisibility(!$step.title.includes(' not'))
});

Then('I open Tool menu', async ({$tags, page, browser}) => {
    await loginPage.toolsButtonLocator.click()
    await checkAxeIfTagged(page, { tags: $tags, browserName: browser.browserType().name() });
});

When(/^I select "([^"]*)" tool$/, async ({page}, toolName: string) => {
    newPagePromise = page.waitForEvent('popup');

    await loginPage.selectToolFromList(toolName)
});

Then(/^New page is opened$/, async ({}) => {
    const newPage = await newPagePromise;
    expect(newPage).toBeTruthy()
});
When(/^I fill (username|password) "([^"]*)"$/, async ({page}, fieldName: string, value: string) => {
    if (fieldName === 'username') await loginPage.usernameLocator.fill(value);
    if (fieldName === 'password') await loginPage.passwordLocator.fill(value);
    await mockPolicy(page)
});

Given('I am not logged in', async ({ page }) => {
  await mockPolicy(page);
  await page.goto(`${homePageUrl}`);
  // await page.waitForResponse((response) => response.url().includes('cookies') && response.status() === 200);
  await loginPage.acceptCookiesIfVisible();
});
