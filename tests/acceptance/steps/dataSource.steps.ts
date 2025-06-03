import { Given, When, Then, Before } from "../support/hooks";
import { DataTable } from "playwright-bdd";
import { DataSourceConfiguration, DataSourcePage } from "./pageObject/dataSource.page";
import { blockResponses } from "../support/commonFunctions";

let dataSourcePage: DataSourcePage;

Before(async ({ page }) => {
  dataSourcePage = new DataSourcePage(page);
});

Given("I navigate to {string}", async ({ page }, name: string) => {
  await dataSourcePage.sidebarNavigateTo(name);
});

Then("a form to add a new data source is displayed", async ({}) => {
  await dataSourcePage.dataSourcePageDisplayed();
});

When("I filled required fields for data source:", async ({}, dataTable: DataTable) => {
  await dataSourcePage.fillDataSourceForm(dataTable.hashes()[0] as unknown as DataSourceConfiguration);
});

Then("new {string} data source is( not) displayed in list", async ({ $step }, name: string) => {
  await dataSourcePage.verifyDataSourceInList(name, !$step.title.includes(" not"));
});

When("I open more {string} data source", async ({}, name: string) => {
  await dataSourcePage.openMoreDataSource(name);
});

Then("{string} data source is( not) removed from list", async ({ $step }, name: string) => {
  let visible = false;
  if ($step.title.includes(" not")) {
    visible = true;
  }
  await dataSourcePage.dataSourceInList(name, visible);
});

When("data source is unavailable", async ({ page }) => {
  await blockResponses(page, /api\/dataSources\//);
});
