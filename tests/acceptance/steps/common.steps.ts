import { Given, When, Then, Before } from '../support/hooks'
import { CommonPage } from "./pageObject/common.page";

let commonPage: CommonPage;

Before(async ({ page }) => {
  commonPage = new CommonPage(page);
});

Given("I am redirected to error page", async ({}) => {
  await commonPage.errorPageDisplayed();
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

Then("{string} message is( not) displayed", async ({  $step }, message: string) => {
  if ($step.title.includes("not")) {
    await commonPage.alertDisplayed("success", message, false);
  } else {
    await commonPage.alertDisplayed("success", message, true);
  }
});

Then("error message {string} appear", async ({  }, message: string) => {
  await commonPage.alertDisplayed("error", message, true);

});

Then("error message {string} appear for required field", async ({ page }, message: string) => {
  await commonPage.errorMessageUnderFieldAppear(message);

});

Then("warning message {string} appear", async ({}, message: string) => {
  await commonPage.alertDisplayed("warning", message, true);
});

Then("warning dialog {string} appear", async ({  }, message: string) => {
  await commonPage.dialogDisplayed(message, true);
});

Then("I can see delete dialog", async ({}) => {
  await commonPage.dialogDisplayed("Delete confirmation");
});

Then('I can see Cancel dialog', async ({}) => {
  await commonPage.dialogDisplayed("Discard changes");
});
