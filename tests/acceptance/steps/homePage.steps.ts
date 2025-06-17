import { expect } from "@playwright/test";
import { LoginPage } from "./pageObject/login.page";
import { Given, When, Then, Before } from "../support/hooks";
import { blockResponses, serverIsUnreachable } from "../support/commonFunctions";
import * as fs from "fs";
import { checkAccessibility } from "../support/checkAccessibility";

const homePageUrl = process.env.HOME_URL || "http://localhost:5173/";
let loginPage: LoginPage;

Before(async ({ page }) => {
  loginPage = new LoginPage(page);
});

Given(/I (try to |)open home page/, async ({ page }) => {
  await page.goto(homePageUrl);
  await page.waitForLoadState("networkidle");
});

Given("I fill credentials for {string} User and Login", async ({ page, $tags }, username: string) => {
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

Then("I see in title {string}", async ({ page }, keyword) => {
  await expect(page)
    .toHaveTitle(new RegExp(keyword));
});

Then("the home page is opened", async ({ page }) => {
  await expect(page)
    .toHaveURL(new RegExp(homePageUrl));
  const violations = await checkAccessibility(page);
  expect(violations)
    .toHaveLength(0);
});

Then("I should see login error message {string}", async ({ page }, message: string) => {
  const loginPage = new LoginPage(page);
  await loginPage.errorMessageDisplayed(message);
});

Given("the authentication server is unreachable", async ({ page }) => {
  await serverIsUnreachable(page);
});

Given("the redirection is unreachable", async ({ page }) => {
  await blockResponses(page, /api\/auth\/login-url/);
});

When("I open user menu", async ({}) => {
  await loginPage.openUserMenu();
});

When("I click {string} menu item", async ({ page }, buttonName: string) => {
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

Given("I am logged in as admin", async ({ page, context }) => {
  await page.goto(homePageUrl);
  await page.waitForLoadState("networkidle");
  await loginPage.fillLoginDetails("tool1_admin");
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
  await loginPage.clickButton("Sign In");
  await page.waitForLoadState("networkidle");
  const cookies = await context.cookies();
  const accessToken = cookies.find(cookie => cookie.name === "access_token").value;
  fs.writeFileSync("./accessToken.txt", accessToken);
});
