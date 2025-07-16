import {expect} from "@playwright/test";
import {LoginPage} from "./pageObject/login.page";
import {Given, When, Then, Before} from "../support/hooks";
import {blockResponses, serverIsUnreachable} from "../support/commonFunctions";
import {checkAccessibility} from "../support/checkAccessibility";

const homePageUrl = process.env.HOME_URL || "http://localhost:5173/";
let loginPage: LoginPage;
let newPagePromise: Promise<any>;
Before(async ({page}) => {
    loginPage = new LoginPage(page);
});

Given(/I (try to |)open home page/, async ({page}) => {
    await page.goto(homePageUrl);
    await page.waitForLoadState("networkidle");
});

Given("I fill credentials for {string} User and Login", async ({page, $tags}, username: string) => {
    await loginPage.fillLoginDetails(username);
    await page.route(/api\/users\/cookiePolicy/, route => {
        route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
                    "message": "Cookie policy retrieved successfully",
                    "data": {
                        "user_id": "7400ddd7-a76d-479a-804e-af46cd2a3d54",
                        "cookie_id": [],
                        "acceptance_datetime": "2025-05-20T12:33:38.077Z",
                        "id": "a4c0ce87-c915-4e89-8c77-1e9edcc31418"
                    }
                }
            )
        });
    });
    const isContractTest = $tags.some(tag => tag === "@contract");
    if (isContractTest) {
        await loginPage.loginWithSchemaValidation();
    } else {
        await loginPage.clickButton("Sign In");
    }
});

Then("I see in title {string}", async ({}, titleName) => {
    await loginPage.verifyTitlePage(titleName);
});

Then("the home page is opened", async ({page}) => {
    await loginPage.verifyUserIsLoggedIn(true);
    await expect(page)
        .toHaveURL(new RegExp(homePageUrl));
    const violations = await checkAccessibility(page);
    expect(violations)
        .toHaveLength(0);
    await page.context()
        .storageState({path: ".auth/auth.json"});
});

Then("I should see login error message {string}", async ({}, message: string) => {
    await loginPage.errorMessageDisplayed(message);
});

Given("the authentication server is unreachable", async ({page}) => {
    await serverIsUnreachable(page);
});

Given("the redirection is unreachable", async ({page}) => {
    await blockResponses(page, /api\/auth\/login-url/);
});

When("I open user menu", async ({}) => {
    await loginPage.openUserMenu();
});

When("I click {string} menu item", async ({}, buttonName: string) => {
    await loginPage.clickMenuItem(buttonName);
});

Then("I can see logout dialog", async ({}) => {
    await loginPage.logoutDialogDisplayed();
});

When("I confirm logout", async ({}) => {
    await loginPage.clickButton("Yes, Log Out");
});

Then("I am logged out", async ({}) => {
    await loginPage.loginPageDisplayed();
});

Given("I am logged in( as admin)( as technician)", async ({ page, $step }) => {
  await page.route(/api\/users\/cookiePolicy/, route => {
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
          "message": "Cookie policy retrieved successfully",
          "data": {
            "user_id": "7400ddd7-a76d-479a-804e-af46cd2a3d54",
            "cookie_id": [],
            "acceptance_datetime": "2025-05-20T12:33:38.077Z",
            "id": "a4c0ce87-c915-4e89-8c77-1e9edcc31418"
          }
        }
      )
    });
  });
  await page.goto(homePageUrl);
  await page.waitForLoadState("networkidle");
  let userName = "tool1_user"
  if($step.title.includes('admin')) userName = "tool1_admin"
  if($step.title.includes('technician')) userName = "tool1_technician"
  if (await page.getByRole("button", { name: "Sign In" })
    .isVisible()) {
    await loginPage.fillLoginDetails(userName);
    await loginPage.clickButton("Sign In");
    await page.waitForLoadState("networkidle");
  } else if (!await page.getByTestId('eu-ldt-toolbox').isVisible()) {
        await page.reload()
    }
});

Then('I should( not) see Tool menu button', async ({$step}) => {
    await loginPage.checkToolsButtonVisibility(!$step.title.includes(' not'))
});

Then('I open Tool menu', async ({}) => {
    await loginPage.toolsButtonLocator.click()
});

When(/^I select "([^"]*)" tool$/, async ({page}, toolName: string) => {
    newPagePromise = page.waitForEvent('popup');

    await loginPage.selectToolFromList(toolName)
});

Then(/^New page is opened$/, async ({}) => {
    const newPage = await newPagePromise;
    expect(newPage).toBeTruthy()
});
