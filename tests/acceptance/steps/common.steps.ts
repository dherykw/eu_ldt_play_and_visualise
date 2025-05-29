import { createBdd } from "playwright-bdd";
import { CommonPage } from "./pageObject/common.page";
import { DataSourcePage } from "./pageObject/dataSource.page";

const { Given, When, Then, Before } = createBdd();
let commonPage: CommonPage;

Before(async ({ page }) => {
  commonPage = new CommonPage(page);
});

Given("I am redirected to error page", async ({ page }) => {
  await commonPage.errorPageDisplayed();
});

Then("no permission error appear", async ({}) => {
//TODO add step implementation
  expect(false)
    .toBeTruthy();
});

When("I click {string} button", async ({ page }, name: string) => {
  await page.getByRole("button", { name })
    .click();
});

Then("{string} message is( not) displayed", async ({ page, $step }, message: string) => {
  if ($step.title.includes("not")) {
    await commonPage.alertDisplayed("info", message, false);
  } else {
    await commonPage.alertDisplayed("info", message, true);
  }
});

Then("error message {string} appear", async ({ page }, message: string) => {
  await commonPage.alertDisplayed("error", message, true);

});

Then("warning message {string} appear", async ({ page }, message: string) => {
  await commonPage.alertDisplayed("warning", message, true);
});

Then("warning dialog {string} appear", async ({ page }, message: string) => {
  await commonPage.dialogDisplayed(message, true);
});

When("I filled required fields for data source except {string}", async ({}, arg: string) => {
  // Step: When I filled required fields for data source except ""
  // From: tests/acceptance/features/data_source-create.feature:37:5
});

Then("new {string} data source is not displayed in list", async ({}, arg: string) => {
  // Step: And new "EU LDT Data Platform" data source is not displayed in list
  // From: tests/acceptance/features/data_source-create.feature:79:5
});

Then("I can see delete dialog", async ({}) => {
  // Step: Then I can see delete dialog
  // From: tests/acceptance/features/data_source-delete.feature:12:5
});

When("I click edit on {string}", async ({}, arg: string) => {
  // Step: When I click edit on "EU LDT Data Platform"
  // From: tests/acceptance/features/data_source-modify.feature:10:5
});

Then("data source configuration is opened with edit mode", async ({}) => {
  // Step: Then data source configuration is opened with edit mode
  // From: tests/acceptance/features/data_source-modify.feature:11:5
});

When("I update data source configuration", async ({}) => {
  // Step: When I update data source configuration
  // From: tests/acceptance/features/data_source-modify.feature:12:5
});
