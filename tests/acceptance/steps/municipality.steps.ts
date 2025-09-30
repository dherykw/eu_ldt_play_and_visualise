import { Given, When, Then, Before } from "../support/hooks";
import { MunicipalityPage } from "./pageObject/municipality.page";
import { blockResponses } from "../support/commonFunctions";
import { checkAccessibility } from "../support/checkAccessibility";
import { expect } from "@playwright/test";

let municipalityPage: MunicipalityPage;

Before(async ({ page }) => {
  municipalityPage = new MunicipalityPage(page);
});

Then(/a form to (add a new|edit) municipality is displayed/, async () => {
  await municipalityPage.municipalityFormDisplayed();
});

When(/^I (fill|edit) required fields for municipality "([^"]*)"/, async ({
                                                                           page,
                                                                           $tags,
                                                                           browser
                                                                         }, operation: string, name: string) => {
  await municipalityPage.fillMunicipalityForm(name, operation.includes("edit"));
  if ($tags.includes("@axe") && browser.browserType()
    .name() === "chromium") {
    const violations = await checkAccessibility(page);
    expect.soft(violations)
      .toHaveLength(0);
  }
});

When("I fill municipality without {string} value", async ({}, emptyFieldName: string) => {
  await municipalityPage.fillMunicipalityFormWithoutField(emptyFieldName);
});

When("I fill municipality with {string} invalid value", async ({}, invalidFieldName: string) => {
  await municipalityPage.fillMunicipalityFormWithInvalidFieldValue(invalidFieldName);

});

When("municipality connection to database is unavailable", async ({ page }) => {
  await blockResponses(page, /api\/municipalities/);
});

When("I open more {string} municipality", async ({}, name: string) => {
  await municipalityPage.openMoreInTable(name);
});

Then("{string} municipality is( not) removed from list", async ({ $step }, name: string) => {
  let visible = false;
  if ($step.title.includes(" not")) {
    visible = true;
  }
  await municipalityPage.nameInList(name, visible);
});

When("add data source {string} to municipality", async ({}, dataSource: string) => {
  await municipalityPage.addDataSource(dataSource);
});

When("I open data source dropdown in municipality", async ({}) => {
  await municipalityPage.openDataSourceDropDown();
});

Then("I (can not )see data source {string} already connected to municipality", async ({ $step }, name: string) => {
  const shouldBeVisible = !$step.title.includes("can not");
  await municipalityPage.dataSourcesListContain(name, shouldBeVisible)
});

Then("(new ){string} municipality is( not) displayed in list", async ({ $step }, name: string) => {
  let visible = true;
  if ($step.title.includes(" not")) {
    visible = false;
  }
  await municipalityPage.nameInList(name, visible);
});

When("I fill boundary information for municipality", async ({}) => {
  await municipalityPage.fillGeoBoundary({});
});

When("I fill invalid boundary information for municipality field {string}", async ({}, fieldName) => {
  await municipalityPage.fillGeoBoundary({ fieldName, lengthAfterDot: 7 });
});

When("I fill overlapping boundary information for municipality", async ({}) => {
  //TODO
});
Given(/^I create municipality for deletion tests$/, async ({ page }) => {
  await page.getByRole("button", { name: "New Municipality" })
    .first()
    .click();
  await municipalityPage.fillMunicipalityForm("AT_MUN_del" + Date.now());
  await page.getByRole("button", { name: "Save" })
    .first()
    .click();
  await municipalityPage.dialogDisplayed('Save', true);
    await page.getByRole("button", { name: "Save" })
    .first()
    .click();
  await municipalityPage.closeAlertDialog();
});
Then(/^I create municipality "([^"]*)" connected to "([^"]*)"$/, async ({}, name:string, dataSourceName:string) => {
  await municipalityPage.clickButton("New Municipality")
  await municipalityPage.fillMunicipalityForm(name, false, dataSourceName);
  await municipalityPage.clickButton("Save");
});


Given('I am logged in as admin bla {string}', async ({}) => {

});
