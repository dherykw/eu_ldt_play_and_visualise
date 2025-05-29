import {expect} from '@playwright/test';
import {createBdd, DataTable} from 'playwright-bdd';
import {DataSourcePage} from "./pageObject/dataSource.page";

const {Given, When, Then, Before} = createBdd();

let dataSourcePage: DataSourcePage;


Before(async ({page}) => {
  dataSourcePage = new DataSourcePage(page);
});

Given('I navigate to {string}', async ({page}, name: string) => {
    await dataSourcePage.sidebarNavigateTo(name);
});

Then('a form to add a new data source is displayed', async ({}) => {
   await dataSourcePage.dataSourcePageDisplayed();
});

When('I select type of data source {string}', async ({}, arg: string) => {
    // Step: When I select type of data source "EU LDT Data Platform"
    // From: tests/acceptance/features/data_source-create.feature:12:5
});

When('I filled required fields for data source:', async ({page}, dataTable: DataTable) => {
  const data = dataTable.hashes();
});

When('I filled required fields for data source', async ({}) => {
    // Step: And I filled required fields for data source
    // From: tests/acceptance/features/data_source-create.feature:13:5
});


Then('new {string} data source is displayed in list', async ({}, arg: string) => {
    // Step: And new "EU LDT Data Platform" data source is displayed in list
    // From: tests/acceptance/features/data_source-create.feature:16:5
});


When('I filled required fields for data source with invalid value of {string}', async ({}, arg: string) => {
    // Step: When I filled required fields for data source with invalid value of ""
    // From: tests/acceptance/features/data_source-create.feature:50:5
});

When('I open more {string} data source', async ({}, arg: string) => {
    // Step: When I open submenu of data "test" data source
    // From: tests/acceptance/features/data_source-delete.feature:10:5
});


Then('{string} data source is( not) removed from list', async ({}, arg: string) => {
    // Step: Then "test" data source is removed from list
    // From: tests/acceptance/features/data_source-delete.feature:14:5
});

When('data source is unavailable', async ({}) => {
    // Step: When data source is unavailable
    // From: tests/acceptance/features/data_source-delete.feature:39:5
});
