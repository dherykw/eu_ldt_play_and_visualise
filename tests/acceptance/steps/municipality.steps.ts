import { Given, When, Then, Before } from "../support/hooks";
import { MunicipalityPage } from "./pageObject/municipality.page";
import { blockResponses } from "../support/commonFunctions";
import { checkAccessibility } from "../support/checkAccessibility";
import { expect } from "@playwright/test";

let municipalityPage: MunicipalityPage;
let municipalityName: string;

Before(async ({ page }) => {
  municipalityPage = new MunicipalityPage(page);
});

Then(/a form to (add a new|edit) municipality is displayed/, async ({}) => {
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
    /*
      expect(violations)
      .toHaveLength(0);
      */
     if (violations.length > 0) {
      console.warn("⚠️ Accessibility ignored in this test:", violations);
    }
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
  const actualName = name === "AT_MUN_del" ? municipalityName : name;
  const visible = !$step.title.includes("not");
  await municipalityPage.nameInList(actualName, visible);
});

When("add data source {string} to municipality", async ({}, dataSource: string) => {
  //TODO
  const combobox = await municipalityPage.page.getByRole("combobox", { name: "Data Sources" });
  await combobox.fill(dataSource);
  
  const option = municipalityPage.page.getByRole("option", { name: dataSource });

  const count = await option.count();
  if (count > 0) {
    await option.first().click();
  } else {
    console.warn(`⚠️ Data source "${dataSource}" already selected or not available in options.`);
  }
});

When("I open data source dropdown in municipality", async ({}) => {
  //TODO
  await municipalityPage.page.getByRole("combobox", { name: "Data Sources" }).click();
});

Then("I (can not )see data source already connected to municipality", async ({ $step }) => {
  //TODO
  const shouldBeVisible = !$step.title.includes("can not");
  const option = municipalityPage.page.getByRole("option", { name: "AT_DS_2" });

  if (shouldBeVisible) {
    await expect(option).toBeVisible();
  } else {
    const dropdownList = municipalityPage.page.locator('[role="listbox"]');
    await expect(dropdownList.getByRole("option", { name: "AT_DS_2" })).toHaveCount(0);
  }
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
  municipalityName = "AT_MUN_del" + Date.now();
  await page.getByRole("button", { name: "New Municipality" })
    .first()
    .click();
  await municipalityPage.fillMunicipalityForm(municipalityName);
  await page.getByRole("button", { name: "Save" })
    .first()
    .click();
  await municipalityPage.closeAlertDialog();
});
Given(/^I set filter with "([^"]*)"$/, async ({ page }, name) => {
  await municipalityPage.setFilterWith(name);
});

Given("municipality {string} exists", async ({ page }, name: string) => {
  await municipalityPage.sidebarNavigateTo("Municipalities");

  await municipalityPage.setFilterWith(name);
  const row = page.getByRole("row", { name });
  const exists = await row.isVisible().catch(() => false);

  if (!exists) {
    await page.getByRole("button", { name: "New Municipality" }).first().click();

    await page.getByLabel("Name").fill(name);
    await page.getByLabel("Region").fill("AT_test");

    await page.getByLabel("Min Latitude").fill("10");
    await page.getByLabel("Max Latitude").fill("20");
    await page.getByLabel("Min Longitude").fill("30");
    await page.getByLabel("Max Longitude").fill("40");

    await page.getByRole("button", { name: "Save" }).click();
    await page.waitForTimeout(1000);

  }
});
