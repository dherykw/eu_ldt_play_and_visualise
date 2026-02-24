// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 *   Fernando Navarro Paez
 *   Blanca Conceiçao San frutos
 */
import {Given, When, Then, Before} from "../support/hooks";
import {DataTable} from "playwright-bdd";
import {DataSourceConfiguration, DataSourcePage} from "./pageObject/dataSource.page";
import {blockEditing, blockResponses, checkAxeIfTagged} from "../support/commonFunctions";

let dataSourcePage: DataSourcePage;

Before(async ({page}) => {
    dataSourcePage = new DataSourcePage(page);
});

Given("I navigate to {string}", async ({}, name: string) => {
    await dataSourcePage.sidebarNavigateTo(name);
});

Then("a form to add a new data source is displayed", async ({}) => {
    await dataSourcePage.dataSourceFormDisplayed();
});

When("I fill required fields for data source:", async ({page, $tags, browser}, dataTable: DataTable) => {
    await dataSourcePage.fillDataSourceForm(dataTable.hashes()[0] as unknown as DataSourceConfiguration);
    await checkAxeIfTagged(page, {tags: $tags, browserName: browser.browserType().name()});
});

Then("new {string} data source is( not) displayed in list", async ({$step}, name: string) => {
    await dataSourcePage.verifyItemIsInList(name, !$step.title.includes(" not"));
});

When("I open more {string} data source", async ({}, name: string) => {
    await dataSourcePage.openMoreInTable(name);
});

Then("{string} data source is( not) removed from list", async ({$step}, name: string) => {
    let visible = false;
    if ($step.title.includes(" not")) {
        visible = true;
    }
    await dataSourcePage.nameInList(name, visible);
});

When("data source is unavailable", async ({page}) => {
    await blockResponses(page, /api\/dataSources\//);
});

When("data source is unavailable for saving", async ({page}) => {
    await blockEditing(page, /api\/dataSources\//);
});

Given(/^I create data source for deletion tests$/, async ({page}) => {
    const dataSourceForDeletion: DataSourceConfiguration = {
        Name: "AT_del" + Date.now(),
        "Source Configuration Type": "EU LDT Data Platform",
        "Source Configuration Url": "http://localhost.eu",
        "Security Configuration Type": "EU LDT IDENTITY MANAGEMENT"
    };
    await page.getByRole("button", {name: "Create"})
        .first()
        .click();
    await dataSourcePage.fillDataSourceForm(dataSourceForDeletion);
    await page.getByRole("button", {name: "Save"})
        .first()
        .click();
    await dataSourcePage.dialogDisplayed('Save', true);
    await page.getByRole("button", {name: "Save"})
        .first()
        .click();
    await dataSourcePage.closeAlertDialog();
});

When('I filter data (source )with {string}', async ({}, name: string) => {
    await dataSourcePage.setFilterWith(name);
});

Given('data source {string} exists', async ({page}, name: string) => {
    const newDataSource: DataSourceConfiguration = {
        Name: name,
        "Source Configuration Type": "EU LDT Data Platform",
        "Source Configuration Url": "http://localhost.eu",
        "Security Configuration Type": "EU LDT IDENTITY MANAGEMENT",
        "Auth Server": "http://localhost.eu",
        "Client ID": "string",
        "Client secret": "string"
    };

    await dataSourcePage.sidebarNavigateTo("Data Sources");

    await page.getByRole("button", {name: "Create"}).first().click();
    await dataSourcePage.fillDataSourceForm(newDataSource);
    await page.getByRole("button", {name: "Save"}).first().click();
    await page.waitForTimeout(1000);
});


Given(/^I create data source "([^"]*)"$/, async ({}, name: string) => {
    let configUrl = 'https://d2ad6b4ur7yvpq.cloudfront.net/naturalearth-3.3.0/ne_50m_populated_places.geojson'
    if (name.toLowerCase().endsWith('fake')) configUrl = 'http://localhost:8081/'
    if (name.toLowerCase().endsWith('base')) configUrl = 'https://tiles.openfreemap.org/styles/liberty'
    if (name.toLowerCase().includes('liberty')) configUrl = 'https://tiles.openfreemap.org/styles/liberty'
    if (name.toLowerCase().includes('bright')) configUrl = 'https://tiles.openfreemap.org/styles/bright'
    if (name.toLowerCase().includes('positron')) configUrl = 'https://tiles.openfreemap.org/styles/positron'

    const dataSourceConfiguration: DataSourceConfiguration = {
        Name: name,
        "Source Configuration Type": "External",
        "Source Configuration Url": configUrl, //name.includes('Fake') ? 'http://localhost:8081/' : 'https://tiles.openfreemap.org/styles/liberty',
        "Security Configuration Type": "Other"
    };
    await dataSourcePage.clickButton("Create");
    await dataSourcePage.fillDataSourceForm(dataSourceConfiguration);
    await dataSourcePage.clickButton("Save");
});
When(/^I (add|modify|remove) headers for (Source|Security) Configuration:$/, async ({}, action: string, configuration: string, dataTable: DataTable) => {
    if (action === 'add') await dataSourcePage.addHeadersToConfigurations(configuration, dataTable.hashes())
    if (action === 'modify') await dataSourcePage.modifyHeadersInConfigurations(configuration, dataTable.hashes())
    if (action === 'remove') await dataSourcePage.removeHeadersFromConfigurations(configuration, dataTable.hashes())
});


Then("I can see delete Data Source with associated elements", async ({page, $tags, browser}) => {
    await dataSourcePage.dialogDisplayed("Delete ");
    await dataSourcePage.dialogDisplayed("Deleting this Data Source will also affect its associated elements. They will be either deleted or disassociated automatically. You can review the outcome of this action for each element in the Actions column.");
    await dataSourcePage.checkDeletingDialogTable()
    await checkAxeIfTagged(page, {tags: $tags, browserName: browser.browserType().name()});
});

Then(/^I can see rows with details of associated elements types:$/, async ({}, dataTable: DataTable) => {
    await dataSourcePage.checkDeletingDialogAssociatedElements(dataTable.hashes())
});
