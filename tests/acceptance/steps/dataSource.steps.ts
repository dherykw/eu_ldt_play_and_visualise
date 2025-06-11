import { Given, When, Then, Before } from "../support/hooks";
import { DataSourcePage } from "./pageObject/dataSource.page";
import { blockResponses } from "../support/commonFunctions";



let dataSourcePage: DataSourcePage;

Before(async ({ page }) => {
  dataSourcePage = new DataSourcePage(page);
});

Given("I navigate to {string}", async ({ page }, name: string) => {
  await dataSourcePage.sidebarNavigateTo(name);
});

Then("a form to add a new data source is displayed", async ({}) => {
  await dataSourcePage.dataSourceFormDisplayed();
});

When("I fill required fields for data source:", async ({  }, dataTable) => {
  await dataSourcePage.fillDataSourceForm(dataTable.hashes()[0]);
});

Then("new {string} data source is displayed in list", async ({ page }, name: string) => {
  await dataSourcePage.verifyItemIsInList(name);
});

When("I open more {string} data source", async ({ page }, name: string) => {
  await dataSourcePage.openMoreInTable(name);
});

Then("{string} data source is( not) removed from list", async ({ $step }, name: string) => {
  let visible = false;
  if ($step.title.includes(" not")) {
    visible = true;
  }
  await dataSourcePage.nameInList(name, visible);
});

When("data source is unavailable", async ({ page }) => {
  await blockResponses(page, /api\/dataSources\//);
});
