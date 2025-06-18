import { Given, When, Then, Before } from "../support/hooks";
import { CommonPage } from "./pageObject/common.page";
import { checkAccessibility } from "../support/checkAccessibility";
import { expect } from "@playwright/test";

let commonPage: CommonPage;

Before(async ({ page }) => {
  commonPage = new CommonPage(page);
});

Given("I am redirected to error page", async ({ page, $tags }) => {
  await commonPage.errorPageDisplayed();
  if ($tags.includes("@axe")) {
    const violations = await checkAccessibility(page);
    expect(violations)
      .toHaveLength(0);
  }
});

Then("no permission error appear", async ({}) => {
//TODO add step implementation
  expect(false)
    .toBeTruthy();
});

When("I click {string} button", async ({ page }, name: string) => {
  await page.getByRole("button", { name })
    .first()
    .click();
});

Then("{string} message is( not) displayed", async ({ page, $tags, $step }, message: string) => {
  if ($step.title.includes("not")) {
    await commonPage.alertDisplayed("success", message, false);
  } else {
    await commonPage.alertDisplayed("success", message, true);
  }
  if ($tags.includes("@axe")) {
    const violations = await checkAccessibility(page);
    expect(violations)
      .toHaveLength(0);
  }
});

Then("error message {string} appear", async ({}, message: string) => {
  await commonPage.alertDisplayed("error", message, true);

});

Then("error message {string} appear for (required )field", async ({ page, $tags }, message: string) => {
  await commonPage.errorMessageUnderFieldAppear(message);
  if ($tags.includes("@axe")) {
    const violations = await checkAccessibility(page);
    expect(violations)
      .toHaveLength(0);
  }
});

Then("warning message {string} appear", async ({}, message: string) => {
  await commonPage.alertDisplayed("warning", message, true);
});

Then("warning dialog {string} appear", async ({}, message: string) => {
  await commonPage.dialogDisplayed(message, true);
});

Then("I can see delete dialog", async ({ page, $tags }) => {
  await commonPage.dialogDisplayed("Delete confirmation");
  if ($tags.includes("@axe")) {
    const violations = await checkAccessibility(page);
    expect(violations)
      .toHaveLength(0);
  }
});

Then('I can see Cancel dialog', async ({}) => {
  await commonPage.dialogDisplayed("Discard changes");
});
Given(/^I close displayed dialog$/, async () => {
  await commonPage.closeAlertDialog()
});
