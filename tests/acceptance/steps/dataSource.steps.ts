import { createBdd, DataTable } from "playwright-bdd";
import { DataSourcePage } from "./pageObject/dataSource.page";
import { blockResponses } from "../support/commonFunctions";

const { Given, When, Then, Before } = createBdd();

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

When("I filled required fields for data source:", async ({ page }, dataTable: DataTable) => {
  await dataSourcePage.fillDataSourceForm(dataTable.hashes()[0]);
});

Then("new {string} data source is displayed in list", async ({ page }, name: string) => {
  await dataSourcePage.verifyDataSourceInList(name);
});

When("I open more {string} data source", async ({ page }, name: string) => {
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
